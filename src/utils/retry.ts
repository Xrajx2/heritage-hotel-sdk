import type { RetryConfig } from '../types/common';

/**
 * Fully resolved retry policy with concrete numeric defaults.
 */
export interface ResolvedRetryConfig {
  maxRetries: number;
  baseDelayMs: number;
  maxDelayMs: number;
  jitterFactor: number;
}

const IDEMPOTENT_METHODS = new Set(['GET', 'HEAD', 'OPTIONS', 'PUT', 'DELETE']);

/**
 * Normalizes a numeric or structured retry configuration into concrete defaults.
 */
export function resolveRetryConfig(input?: number | RetryConfig): ResolvedRetryConfig {
  if (typeof input === 'number') {
    return {
      maxRetries: Math.max(0, Math.floor(input)),
      baseDelayMs: 200,
      maxDelayMs: 5000,
      jitterFactor: 0.2,
    };
  }
  return {
    maxRetries: Math.max(0, Math.floor(input?.maxRetries ?? 3)),
    baseDelayMs: Math.max(1, input?.baseDelayMs ?? 200),
    maxDelayMs: Math.max(1, input?.maxDelayMs ?? 5000),
    jitterFactor: Math.min(1, Math.max(0, input?.jitterFactor ?? 0.2)),
  };
}

/**
 * Returns `true` if the HTTP method is inherently idempotent.
 */
export function isIdempotentMethod(method: string): boolean {
  return IDEMPOTENT_METHODS.has(method.toUpperCase());
}

/**
 * Determines whether a request may be safely retried after a transient failure.
 * Non-idempotent methods (`POST`, `PATCH`) are NEVER retried unless an `idempotencyKey` is set.
 */
export function canRetryRequest(method: string, hasIdempotencyKey: boolean): boolean {
  return isIdempotentMethod(method) || hasIdempotencyKey;
}

/**
 * Returns `true` if the HTTP status code represents a transient retryable error (`429` or `5xx`).
 */
export function isRetryableStatus(status: number): boolean {
  return status === 429 || (status >= 500 && status <= 599);
}

/**
 * Parses an HTTP `Retry-After` header (delta-seconds or HTTP-date) into milliseconds.
 */
export function parseRetryAfterMs(headerValue: string | null): number | undefined {
  if (!headerValue) {
    return undefined;
  }
  const trimmed = headerValue.trim();
  if (/^\d+(?:\.\d+)?$/.test(trimmed)) {
    return Math.max(0, Math.round(Number(trimmed) * 1000));
  }
  const dateMs = Date.parse(trimmed);
  if (!Number.isNaN(dateMs)) {
    return Math.max(0, dateMs - Date.now());
  }
  return undefined;
}

/**
 * Computes exponential backoff delay with symmetric random jitter, honoring `Retry-After` when present.
 */
export function computeBackoffDelayMs(
  attempt: number,
  config: ResolvedRetryConfig,
  retryAfterMs?: number,
  randomFn: () => number = Math.random,
): number {
  if (retryAfterMs !== undefined) {
    return Math.min(config.maxDelayMs, Math.max(0, retryAfterMs));
  }
  const exponential = Math.min(config.maxDelayMs, config.baseDelayMs * 2 ** Math.max(0, attempt));
  const jitterSpread = exponential * config.jitterFactor;
  const delta = (randomFn() * 2 - 1) * jitterSpread;
  return Math.max(0, Math.round(Math.min(config.maxDelayMs, exponential + delta)));
}

/**
 * Sleeps for `delayMs` milliseconds, rejecting early if `signal` aborts.
 */
export function sleep(delayMs: number, signal?: AbortSignal): Promise<void> {
  if (delayMs <= 0) {
    return signal?.aborted
      ? Promise.reject(signal.reason ?? new Error('Aborted'))
      : Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason ?? new Error('Aborted'));
      return;
    }
    const timer = setTimeout(() => {
      cleanup();
      resolve();
    }, delayMs);
    const onAbort = () => {
      clearTimeout(timer);
      cleanup();
      reject(signal?.reason ?? new Error('Aborted'));
    };
    const cleanup = () => {
      signal?.removeEventListener('abort', onAbort);
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}
