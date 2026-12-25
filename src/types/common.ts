import type { SupportedLocale } from '../locale/i18n';

/**
 * Standard pagination query parameters.
 */
export interface PaginationParams {
  /** 1-indexed page number. Defaults to `1`. */
  page?: number;
  /** Number of items per page (1–100). Defaults to `10`. */
  pageSize?: number;
}

/**
 * Pagination metadata returned by list endpoints.
 */
export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
}

/**
 * Standard paginated API response envelope.
 */
export interface PaginatedResponse<T> {
  data: T[];
  pagination: PaginationMeta;
}

/**
 * Standard API error envelope returned by the Heritage Hotel Group API.
 */
export interface ApiErrorEnvelope {
  error: {
    code: string;
    message: string;
    requestId: string;
    timestamp: string;
    details?: Record<string, unknown>;
  };
}

/**
 * Per-request execution options accepted by SDK methods.
 */
export interface RequestOptions {
  /** Optional abort signal for caller-initiated cancellation. */
  signal?: AbortSignal;
  /** Per-request timeout override in milliseconds. */
  timeoutMs?: number;
  /** Idempotency key for safely retrying mutating requests (`POST`, `PATCH`). */
  idempotencyKey?: string;
  /** Additional non-sensitive request headers (e.g. tracing headers). */
  headers?: Record<string, string>;
}

/**
 * Retry policy configuration for transient failures.
 */
export interface RetryConfig {
  /** Maximum number of retry attempts after the initial try. Defaults to `3`. */
  maxRetries?: number;
  /** Initial backoff delay in milliseconds. Defaults to `200`. */
  baseDelayMs?: number;
  /** Upper bound for computed backoff delay in milliseconds. Defaults to `5000`. */
  maxDelayMs?: number;
  /** Random jitter factor in `[0, 1]`. Defaults to `0.2`. */
  jitterFactor?: number;
}

/**
 * Safe request metadata passed to {@link ObservabilityHooks.onRequest}.
 * Never contains API keys, request bodies, or guest personal data.
 */
export interface RequestHookEvent {
  requestId: string;
  method: string;
  path: string;
  attempt: number;
  hasIdempotencyKey: boolean;
  timestamp: string;
}

/**
 * Safe response metadata passed to {@link ObservabilityHooks.onResponse}.
 * Never contains API keys, response bodies, or guest personal data.
 */
export interface ResponseHookEvent {
  requestId: string;
  method: string;
  path: string;
  status: number;
  durationMs: number;
  attempt: number;
  timestamp: string;
}

/**
 * Safe error metadata passed to {@link ObservabilityHooks.onError}.
 */
export interface ErrorHookEvent {
  requestId: string;
  method: string;
  path: string;
  errorName: string;
  errorCode: string;
  statusCode?: number;
  message: string;
  durationMs: number;
  attempt: number;
  timestamp: string;
}

/**
 * Safe retry metadata passed to {@link ObservabilityHooks.onRetry}.
 */
export interface RetryHookEvent {
  requestId: string;
  method: string;
  path: string;
  attempt: number;
  nextAttempt: number;
  delayMs: number;
  reason: string;
  timestamp: string;
}

/**
 * Optional observability callbacks for telemetry, logging, and error-class tracking.
 * All payloads are stripped of secrets and guest personal data.
 */
export interface ObservabilityHooks {
  onRequest?: (event: RequestHookEvent) => void;
  onResponse?: (event: ResponseHookEvent) => void;
  onError?: (event: ErrorHookEvent) => void;
  onRetry?: (event: RetryHookEvent) => void;
}

/**
 * Configuration options for initializing {@link HotelClient}.
 */
export interface HotelClientConfig {
  /** API key for `X-API-Key` authentication. Falls back to `HOTEL_API_KEY`. */
  apiKey?: string;
  /** Base URL of the API (including `/v1`). Falls back to `HOTEL_API_BASE_URL`. */
  baseUrl?: string;
  /** Request timeout in milliseconds. Defaults to `10000`. */
  timeout?: number;
  /** Maximum retry count or detailed retry config. Defaults to `3` retries. */
  retries?: number | RetryConfig;
  /** Custom `fetch` implementation (defaults to `globalThis.fetch`). */
  fetch?: typeof fetch;
  /** Default locale (`'en'`, `'hi'`, or `'gu'`) for error messages and formatting. Defaults to `'en'`. */
  locale?: SupportedLocale;
  /** Optional observability hooks for metrics and tracing. */
  hooks?: ObservabilityHooks;
}
