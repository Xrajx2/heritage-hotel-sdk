import { describe, expect, it } from 'vitest';
import {
  canRetryRequest,
  computeBackoffDelayMs,
  isIdempotentMethod,
  isRetryableStatus,
  parseRetryAfterMs,
  resolveRetryConfig,
  sleep,
} from '../../../src/utils/retry';

describe('retry and backoff utilities', () => {
  it('resolves numeric and structured retry configs', () => {
    expect(resolveRetryConfig(undefined)).toEqual({
      maxRetries: 3,
      baseDelayMs: 200,
      maxDelayMs: 5000,
      jitterFactor: 0.2,
    });
    expect(resolveRetryConfig(1).maxRetries).toBe(1);
    expect(
      resolveRetryConfig({ maxRetries: 5, baseDelayMs: 100, maxDelayMs: 1000, jitterFactor: 0.5 }),
    ).toEqual({
      maxRetries: 5,
      baseDelayMs: 100,
      maxDelayMs: 1000,
      jitterFactor: 0.5,
    });
  });

  it('enforces idempotency guards for non-idempotent methods', () => {
    expect(isIdempotentMethod('GET')).toBe(true);
    expect(isIdempotentMethod('DELETE')).toBe(true);
    expect(isIdempotentMethod('POST')).toBe(false);
    expect(isIdempotentMethod('PATCH')).toBe(false);

    expect(canRetryRequest('GET', false)).toBe(true);
    expect(canRetryRequest('POST', false)).toBe(false);
    expect(canRetryRequest('POST', true)).toBe(true);
    expect(canRetryRequest('PATCH', false)).toBe(false);
    expect(canRetryRequest('PATCH', true)).toBe(true);
  });

  it('identifies retryable HTTP statuses and parses Retry-After', () => {
    expect(isRetryableStatus(429)).toBe(true);
    expect(isRetryableStatus(500)).toBe(true);
    expect(isRetryableStatus(503)).toBe(true);
    expect(isRetryableStatus(400)).toBe(false);
    expect(isRetryableStatus(404)).toBe(false);

    expect(parseRetryAfterMs(null)).toBeUndefined();
    expect(parseRetryAfterMs('2')).toBe(2000);
    expect(parseRetryAfterMs('0.5')).toBe(500);
    const future = new Date(Date.now() + 2000).toUTCString();
    expect(parseRetryAfterMs(future)!).toBeGreaterThanOrEqual(0);
    expect(parseRetryAfterMs('invalid-date')).toBeUndefined();
  });

  it('computes exponential backoff with jitter and honors caps', () => {
    const cfg = { maxRetries: 3, baseDelayMs: 100, maxDelayMs: 500, jitterFactor: 0.2 };
    expect(computeBackoffDelayMs(0, cfg, undefined, () => 0.5)).toBe(100);
    expect(computeBackoffDelayMs(1, cfg, undefined, () => 0.5)).toBe(200);
    expect(computeBackoffDelayMs(2, cfg, undefined, () => 1)).toBe(480);
    expect(computeBackoffDelayMs(5, cfg, undefined, () => 0.5)).toBe(500);
    expect(computeBackoffDelayMs(0, cfg, 250)).toBe(250);
    expect(computeBackoffDelayMs(0, cfg, 9999)).toBe(500);
  });

  it('sleeps and cancels cleanly on AbortSignal', async () => {
    await expect(sleep(0)).resolves.toBeUndefined();

    const already = new AbortController();
    already.abort(new Error('already aborted'));
    await expect(sleep(50, already.signal)).rejects.toThrow('already aborted');
    await expect(sleep(0, already.signal)).rejects.toThrow('already aborted');

    const controller = new AbortController();
    const pending = sleep(5000, controller.signal);
    controller.abort(new Error('cancelled'));
    await expect(pending).rejects.toThrow('cancelled');
  });
});
