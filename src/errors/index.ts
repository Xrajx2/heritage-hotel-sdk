import { redactObject, redactString } from '../utils/redact';

/**
 * Common initialization metadata for all typed SDK errors.
 */
export interface HotelSdkErrorOptions {
  code: string;
  message: string;
  requestId?: string;
  statusCode?: number;
  details?: Record<string, unknown>;
  cause?: unknown;
  secrets?: string[];
}

/**
 * Base error class thrown by `@xrajx2/heritage-hotel-sdk`.
 * Automatically redacts sensitive secrets from `message` and `details`.
 */
export class HotelSdkError extends Error {
  public readonly code: string;
  public readonly requestId: string;
  public readonly statusCode?: number;
  public readonly details?: Record<string, unknown>;
  public readonly timestamp: string;

  constructor(options: HotelSdkErrorOptions) {
    const secrets = options.secrets ?? [];
    super(
      redactString(options.message, secrets),
      options.cause ? { cause: options.cause } : undefined,
    );
    this.name = 'HotelSdkError';
    this.code = options.code;
    this.requestId = options.requestId ?? 'unknown';
    this.statusCode = options.statusCode;
    this.details = options.details
      ? (redactObject(options.details, { secrets }) as Record<string, unknown>)
      : undefined;
    this.timestamp = new Date().toISOString();
    Object.setPrototypeOf(this, new.target.prototype);
  }

  /**
   * Safe serializable representation suitable for structured logs.
   */
  public toJSON(): Record<string, unknown> {
    return {
      name: this.name,
      code: this.code,
      message: this.message,
      requestId: this.requestId,
      statusCode: this.statusCode,
      details: this.details,
      timestamp: this.timestamp,
    };
  }
}

/**
 * Thrown on HTTP `401` / `403` authentication or authorization failures, or missing API key.
 */
export class AuthError extends HotelSdkError {
  constructor(options: Omit<HotelSdkErrorOptions, 'code'> & { code?: string }) {
    super({
      ...options,
      code: options.code ?? 'AUTH_ERROR',
      statusCode: options.statusCode ?? 401,
    });
    this.name = 'AuthError';
  }
}

/**
 * Thrown on HTTP `400` / `422` validation failures.
 */
export class ValidationError extends HotelSdkError {
  constructor(options: Omit<HotelSdkErrorOptions, 'code'> & { code?: string }) {
    super({
      ...options,
      code: options.code ?? 'VALIDATION_ERROR',
      statusCode: options.statusCode ?? 400,
    });
    this.name = 'ValidationError';
  }
}

/**
 * Thrown on HTTP `404` resource not found responses.
 */
export class NotFoundError extends HotelSdkError {
  constructor(options: Omit<HotelSdkErrorOptions, 'code'> & { code?: string }) {
    super({
      ...options,
      code: options.code ?? 'NOT_FOUND',
      statusCode: options.statusCode ?? 404,
    });
    this.name = 'NotFoundError';
  }
}

/**
 * Thrown on HTTP `429` rate limit responses.
 */
export class RateLimitError extends HotelSdkError {
  /** Suggested wait time before retrying, in milliseconds. */
  public readonly retryAfterMs?: number;

  constructor(
    options: Omit<HotelSdkErrorOptions, 'code'> & { code?: string; retryAfterMs?: number },
  ) {
    super({
      ...options,
      code: options.code ?? 'RATE_LIMITED',
      statusCode: options.statusCode ?? 429,
    });
    this.name = 'RateLimitError';
    this.retryAfterMs = options.retryAfterMs;
  }
}

/**
 * Thrown on HTTP `5xx` server-side errors.
 */
export class ServerError extends HotelSdkError {
  constructor(options: Omit<HotelSdkErrorOptions, 'code'> & { code?: string }) {
    super({
      ...options,
      code: options.code ?? 'SERVER_ERROR',
      statusCode: options.statusCode ?? 500,
    });
    this.name = 'ServerError';
  }
}

/**
 * Thrown on transport-level network errors, DNS failures, aborts, or timeouts.
 */
export class NetworkError extends HotelSdkError {
  constructor(options: Omit<HotelSdkErrorOptions, 'code'> & { code?: string }) {
    super({
      ...options,
      code: options.code ?? 'NETWORK_ERROR',
    });
    this.name = 'NetworkError';
  }
}

/**
 * Thrown when a request exceeds its configured timeout. Extends {@link NetworkError}.
 */
export class TimeoutError extends NetworkError {
  /** Timeout threshold that was exceeded, in milliseconds. */
  public readonly timeoutMs: number;

  constructor(options: Omit<HotelSdkErrorOptions, 'code'> & { code?: string; timeoutMs: number }) {
    super({
      ...options,
      code: options.code ?? 'TIMEOUT_ERROR',
    });
    this.name = 'TimeoutError';
    this.timeoutMs = options.timeoutMs;
  }
}
