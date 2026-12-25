import {
  AuthError,
  HotelSdkError,
  NetworkError,
  NotFoundError,
  RateLimitError,
  ServerError,
  TimeoutError,
  ValidationError,
} from '../errors/index';
import { t, type SupportedLocale } from '../locale/i18n';
import type {
  ApiErrorEnvelope,
  ObservabilityHooks,
  RequestOptions,
  RetryConfig,
} from '../types/common';
import { redactString } from './redact';
import {
  canRetryRequest,
  computeBackoffDelayMs,
  isRetryableStatus,
  parseRetryAfterMs,
  resolveRetryConfig,
  sleep,
  type ResolvedRetryConfig,
} from './retry';

/**
 * Internal options used to construct {@link HttpClient}.
 */
export interface HttpClientOptions {
  apiKey: string;
  baseUrl: string;
  timeoutMs: number;
  retries?: number | RetryConfig;
  fetchImpl: typeof fetch;
  locale: SupportedLocale;
  hooks?: ObservabilityHooks;
}

/**
 * Internal HTTP request descriptor.
 */
export interface HttpRequestDescriptor {
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  path: string;
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  options?: RequestOptions;
}

function generateClientRequestId(): string {
  const rand = Math.random().toString(16).slice(2, 10);
  return `cli_${Date.now().toString(16)}_${rand}`;
}

function combineSignals(
  callerSignal: AbortSignal | undefined,
  timeoutMs: number,
): { signal: AbortSignal; didTimeout: () => boolean; cleanup: () => void } {
  const controller = new AbortController();
  let timedOut = false;

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort(new Error('TIMEOUT'));
  }, timeoutMs);

  const onCallerAbort = () => {
    controller.abort(callerSignal?.reason ?? new Error('ABORTED'));
  };

  if (callerSignal) {
    if (callerSignal.aborted) {
      clearTimeout(timer);
      controller.abort(callerSignal.reason ?? new Error('ABORTED'));
    } else {
      callerSignal.addEventListener('abort', onCallerAbort, { once: true });
    }
  }

  return {
    signal: controller.signal,
    didTimeout: () => timedOut,
    cleanup: () => {
      clearTimeout(timer);
      callerSignal?.removeEventListener('abort', onCallerAbort);
    },
  };
}

/**
 * Low-level HTTP transport with auth injection, timeout handling, retry/backoff,
 * typed error mapping, secret redaction, and PII-safe observability hooks.
 */
export class HttpClient {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly retryConfig: ResolvedRetryConfig;
  private readonly fetchImpl: typeof fetch;
  private readonly locale: SupportedLocale;
  private readonly hooks?: ObservabilityHooks;

  constructor(options: HttpClientOptions) {
    this.apiKey = options.apiKey;
    this.baseUrl = options.baseUrl.replace(/\/+$/, '');
    this.timeoutMs = options.timeoutMs;
    this.retryConfig = resolveRetryConfig(options.retries);
    this.fetchImpl = options.fetchImpl;
    this.locale = options.locale;
    this.hooks = options.hooks;
  }

  private buildUrl(
    path: string,
    query?: Record<string, string | number | boolean | undefined>,
  ): string {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const url = new URL(`${this.baseUrl}${normalizedPath}`);
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined) {
          url.searchParams.set(key, String(value));
        }
      }
    }
    return url.toString();
  }

  private buildErrorFromResponse(
    status: number,
    requestId: string,
    envelope: Partial<ApiErrorEnvelope> | null,
    retryAfterHeader: string | null,
  ): HotelSdkError {
    const errBody = envelope?.error;
    const resolvedRequestId = errBody?.requestId ?? requestId;
    const rawDetail = errBody?.message ?? `HTTP ${status}`;
    const details = errBody?.details;
    const secrets = [this.apiKey];

    if (status === 401 || status === 403) {
      return new AuthError({
        code: errBody?.code ?? 'AUTH_ERROR',
        statusCode: status,
        requestId: resolvedRequestId,
        message: errBody?.message ?? t('error.authFailed', undefined, this.locale),
        details,
        secrets,
      });
    }
    if (status === 400 || status === 422) {
      return new ValidationError({
        code: errBody?.code ?? 'VALIDATION_ERROR',
        statusCode: status,
        requestId: resolvedRequestId,
        message: t('error.validationFailed', { detail: rawDetail }, this.locale),
        details,
        secrets,
      });
    }
    if (status === 404) {
      return new NotFoundError({
        code: errBody?.code ?? 'NOT_FOUND',
        statusCode: status,
        requestId: resolvedRequestId,
        message: t('error.notFound', { detail: rawDetail }, this.locale),
        details,
        secrets,
      });
    }
    if (status === 429) {
      const retryAfterMs = parseRetryAfterMs(retryAfterHeader) ?? 0;
      return new RateLimitError({
        code: errBody?.code ?? 'RATE_LIMITED',
        statusCode: status,
        requestId: resolvedRequestId,
        message: t('error.rateLimited', { retryAfterMs }, this.locale),
        details,
        retryAfterMs,
        secrets,
      });
    }
    if (status >= 500) {
      return new ServerError({
        code: errBody?.code ?? 'SERVER_ERROR',
        statusCode: status,
        requestId: resolvedRequestId,
        message: t('error.serverError', { status, detail: rawDetail }, this.locale),
        details,
        secrets,
      });
    }
    return new HotelSdkError({
      code: errBody?.code ?? `HTTP_${status}`,
      statusCode: status,
      requestId: resolvedRequestId,
      message: rawDetail,
      details,
      secrets,
    });
  }

  private safeEmit(callback: (() => void) | undefined): void {
    if (!callback) {
      return;
    }
    try {
      callback();
    } catch {
      // Observability hooks must never break SDK requests.
    }
  }

  /**
   * Executes a typed JSON HTTP request with retries, timeout, and observability hooks.
   */
  public async request<T>(descriptor: HttpRequestDescriptor): Promise<T> {
    const { method, path, query, body, options } = descriptor;
    const url = this.buildUrl(path, query);
    const timeoutMs = options?.timeoutMs ?? this.timeoutMs;
    const idempotencyKey = options?.idempotencyKey?.trim() || undefined;
    const hasIdempotencyKey = Boolean(idempotencyKey);
    const retryAllowed = canRetryRequest(method, hasIdempotencyKey);
    const maxAttempts = retryAllowed ? this.retryConfig.maxRetries + 1 : 1;

    const headers: Record<string, string> = {
      accept: 'application/json',
      'x-api-key': this.apiKey,
      ...options?.headers,
    };
    if (idempotencyKey) {
      headers['idempotency-key'] = idempotencyKey;
    }
    let serializedBody: string | undefined;
    if (body !== undefined) {
      headers['content-type'] = 'application/json';
      serializedBody = JSON.stringify(body);
    }

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const clientRequestId = generateClientRequestId();
      const startedAt = Date.now();
      const { signal, didTimeout, cleanup } = combineSignals(options?.signal, timeoutMs);

      this.safeEmit(() =>
        this.hooks?.onRequest?.({
          requestId: clientRequestId,
          method,
          path,
          attempt,
          hasIdempotencyKey,
          timestamp: new Date().toISOString(),
        }),
      );

      if (options?.signal?.aborted) {
        const sdkError = new NetworkError({
          code: 'ABORTED',
          requestId: clientRequestId,
          message: t('error.aborted', undefined, this.locale),
          cause: options.signal.reason,
          secrets: [this.apiKey],
        });
        this.safeEmit(() =>
          this.hooks?.onError?.({
            requestId: sdkError.requestId,
            method,
            path,
            errorName: sdkError.name,
            errorCode: sdkError.code,
            message: redactString(sdkError.message, [this.apiKey]),
            durationMs: Date.now() - startedAt,
            attempt,
            timestamp: new Date().toISOString(),
          }),
        );
        cleanup();
        throw sdkError;
      }

      try {
        const response = await this.fetchImpl(url, {
          method,
          headers,
          body: serializedBody,
          signal,
        });
        const durationMs = Date.now() - startedAt;
        const responseRequestId = response.headers.get('x-request-id') ?? clientRequestId;

        if (response.ok) {
          this.safeEmit(() =>
            this.hooks?.onResponse?.({
              requestId: responseRequestId,
              method,
              path,
              status: response.status,
              durationMs,
              attempt,
              timestamp: new Date().toISOString(),
            }),
          );
          if (response.status === 204) {
            return undefined as T;
          }
          return (await response.json()) as T;
        }

        let errorEnvelope: Partial<ApiErrorEnvelope> | null = null;
        try {
          errorEnvelope = (await response.json()) as Partial<ApiErrorEnvelope>;
        } catch {
          errorEnvelope = null;
        }
        const retryAfterHeader = response.headers.get('retry-after');
        const sdkError = this.buildErrorFromResponse(
          response.status,
          responseRequestId,
          errorEnvelope,
          retryAfterHeader,
        );

        this.safeEmit(() =>
          this.hooks?.onError?.({
            requestId: sdkError.requestId,
            method,
            path,
            errorName: sdkError.name,
            errorCode: sdkError.code,
            statusCode: sdkError.statusCode,
            message: redactString(sdkError.message, [this.apiKey]),
            durationMs,
            attempt,
            timestamp: new Date().toISOString(),
          }),
        );

        if (
          attempt + 1 < maxAttempts &&
          retryAllowed &&
          isRetryableStatus(response.status)
        ) {
          const retryAfterMs =
            sdkError instanceof RateLimitError ? sdkError.retryAfterMs : undefined;
          const delayMs = computeBackoffDelayMs(attempt, this.retryConfig, retryAfterMs);
          this.safeEmit(() =>
            this.hooks?.onRetry?.({
              requestId: sdkError.requestId,
              method,
              path,
              attempt,
              nextAttempt: attempt + 1,
              delayMs,
              reason: `HTTP ${response.status}`,
              timestamp: new Date().toISOString(),
            }),
          );
          cleanup();
          await sleep(delayMs, options?.signal);
          continue;
        }

        throw sdkError;
      } catch (err) {
        const durationMs = Date.now() - startedAt;

        if (err instanceof HotelSdkError) {
          throw err;
        }

        let sdkError: NetworkError;
        if (didTimeout()) {
          sdkError = new TimeoutError({
            requestId: clientRequestId,
            timeoutMs,
            message: t('error.timeout', { timeoutMs }, this.locale),
            cause: err,
            secrets: [this.apiKey],
          });
        } else if (options?.signal?.aborted) {
          sdkError = new NetworkError({
            code: 'ABORTED',
            requestId: clientRequestId,
            message: t('error.aborted', undefined, this.locale),
            cause: err,
            secrets: [this.apiKey],
          });
        } else {
          const detail = err instanceof Error ? err.message : String(err);
          sdkError = new NetworkError({
            requestId: clientRequestId,
            message: t('error.networkError', { detail }, this.locale),
            cause: err,
            secrets: [this.apiKey],
          });
        }

        this.safeEmit(() =>
          this.hooks?.onError?.({
            requestId: sdkError.requestId,
            method,
            path,
            errorName: sdkError.name,
            errorCode: sdkError.code,
            message: redactString(sdkError.message, [this.apiKey]),
            durationMs,
            attempt,
            timestamp: new Date().toISOString(),
          }),
        );

        const canRetryNetwork =
          attempt + 1 < maxAttempts && retryAllowed && !options?.signal?.aborted;
        if (canRetryNetwork) {
          const delayMs = computeBackoffDelayMs(attempt, this.retryConfig);
          this.safeEmit(() =>
            this.hooks?.onRetry?.({
              requestId: sdkError.requestId,
              method,
              path,
              attempt,
              nextAttempt: attempt + 1,
              delayMs,
              reason: sdkError.code,
              timestamp: new Date().toISOString(),
            }),
          );
          cleanup();
          await sleep(delayMs, options?.signal);
          continue;
        }

        throw sdkError;
      } finally {
        cleanup();
      }
    }

    throw new NetworkError({
      message: t('error.networkError', { detail: 'Exhausted retry attempts' }, this.locale),
      secrets: [this.apiKey],
    });
  }
}
