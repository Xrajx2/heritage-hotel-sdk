import { describe, expect, it } from 'vitest';
import {
  AuthError,
  HotelSdkError,
  NetworkError,
  NotFoundError,
  RateLimitError,
  ServerError,
  TimeoutError,
  ValidationError,
} from '../../src/errors';

describe('typed SDK error hierarchy', () => {
  it('sets requestId, code, statusCode, and redacts API keys in messages and details', () => {
    const secret = 'client-secret-key-xyz';
    const err = new AuthError({
      message: `Bad key: ${secret}`,
      requestId: 'req_auth_1',
      details: { provided: secret, hint: 'check env' },
      secrets: [secret],
    });

    expect(err).toBeInstanceOf(HotelSdkError);
    expect(err).toBeInstanceOf(AuthError);
    expect(err.statusCode).toBe(401);
    expect(err.requestId).toBe('req_auth_1');
    expect(err.message).not.toContain(secret);
    expect(err.message).toContain('[REDACTED]');
    expect(JSON.stringify(err.toJSON())).not.toContain(secret);
  });

  it('constructs all typed error subclasses with defaults', () => {
    expect(new ValidationError({ message: 'bad', requestId: 'r1' }).statusCode).toBe(400);
    expect(new NotFoundError({ message: 'missing', requestId: 'r2' }).statusCode).toBe(404);
    const rl = new RateLimitError({ message: 'slow', requestId: 'r3', retryAfterMs: 1200 });
    expect(rl.statusCode).toBe(429);
    expect(rl.retryAfterMs).toBe(1200);
    expect(new ServerError({ message: 'boom', requestId: 'r4' }).statusCode).toBe(500);
    expect(new NetworkError({ message: 'dns', requestId: 'r5' }).code).toBe('NETWORK_ERROR');
    const timeout = new TimeoutError({ message: 'slow', requestId: 'r6', timeoutMs: 250 });
    expect(timeout).toBeInstanceOf(NetworkError);
    expect(timeout.timeoutMs).toBe(250);
  });
});
