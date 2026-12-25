import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthError, HotelClient, NetworkError } from '../../src';

describe('HotelClient initialization and observability safety', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  it('throws AuthError when apiKey is missing from config and env', () => {
    delete process.env.HOTEL_API_KEY;
    expect(() => new HotelClient()).toThrow(AuthError);
  });

  it('reads apiKey, baseUrl, and locale from environment variables', async () => {
    process.env.HOTEL_API_KEY = 'env-test-key-1234';
    process.env.HOTEL_API_BASE_URL = 'https://mock.local/v1';
    process.env.HOTEL_API_LOCALE = 'hi';

    const mockFetch = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
      expect(String(url)).toBe('https://mock.local/v1/properties?page=1&pageSize=2');
      const headers = init?.headers as Record<string, string>;
      expect(headers['x-api-key']).toBe('env-test-key-1234');
      return new Response(
        JSON.stringify({
          data: [],
          pagination: { page: 1, pageSize: 2, totalItems: 0, totalPages: 1, hasNextPage: false },
        }),
        { status: 200, headers: { 'content-type': 'application/json', 'x-request-id': 'req_env' } },
      );
    });

    const client = new HotelClient({ fetch: mockFetch as typeof fetch });
    expect(client.locale.locale).toBe('hi');
    expect(client.locale.formatINRCompact(123500000)).toBe('₹12.35 लाख');
    await client.properties.list({ page: 1, pageSize: 2 });
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('never leaks API keys or guest PII in observability hook events', async () => {
    const apiKey = 'hook-secret-api-key-7777';
    const events: unknown[] = [];

    const mockFetch = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          id: 'gst_9001',
          fullName: 'Priya Sharma',
          email: 'priya.sharma@example.in',
          phone: '+91-9811122233',
          nationality: 'IN',
          createdAt: '2026-12-25T05:30:00.000Z',
        }),
        {
          status: 201,
          headers: { 'content-type': 'application/json', 'x-request-id': 'req_hook' },
        },
      );
    });

    const client = new HotelClient({
      apiKey,
      baseUrl: 'https://mock.local/v1',
      fetch: mockFetch as typeof fetch,
      hooks: {
        onRequest: (e) => {
          events.push(e);
          throw new Error('hook error must be swallowed');
        },
        onResponse: (e) => events.push(e),
        onError: (e) => events.push(e),
        onRetry: (e) => events.push(e),
      },
    });

    await client.guests.create({
      fullName: 'Priya Sharma',
      email: 'priya.sharma@example.in',
      phone: '+91-9811122233',
    });

    const serialized = JSON.stringify(events);
    expect(serialized).not.toContain(apiKey);
    expect(serialized).not.toContain('Priya Sharma');
    expect(serialized).not.toContain('priya.sharma@example.in');
    expect(serialized).not.toContain('+91-9811122233');
    expect(events.length).toBe(2);
  });

  it('retries network failures for idempotent GET requests and respects caller AbortSignal', async () => {
    let calls = 0;
    const mockFetch = vi.fn(async () => {
      calls += 1;
      if (calls === 1) {
        throw new TypeError('temporary ECONNRESET');
      }
      return new Response(JSON.stringify({ id: 'prop_1', name: 'Palace' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    });

    const client = new HotelClient({
      apiKey: 'net-test-key',
      baseUrl: 'https://mock.local/v1',
      retries: { maxRetries: 2, baseDelayMs: 5, maxDelayMs: 20, jitterFactor: 0 },
      fetch: mockFetch as typeof fetch,
    });

    const result = await client.properties.get('prop_1');
    expect(result.id).toBe('prop_1');
    expect(calls).toBe(2);

    const controller = new AbortController();
    controller.abort();
    await expect(
      client.properties.get('prop_1', { signal: controller.signal }),
    ).rejects.toBeInstanceOf(NetworkError);
  });

  it('binds client locale helpers cleanly', () => {
    const client = new HotelClient({
      apiKey: 'locale-helper-key',
      baseUrl: 'https://mock.local/v1',
      locale: 'gu',
      fetch: vi.fn() as typeof fetch,
    });
    expect(client.locale.formatINR(123456750)).toBe('₹12,34,567.50');
    expect(client.locale.formatINRCompact(1200000000)).toBe('₹1.2 કરોડ');
    expect(client.locale.formatDateIST('2026-12-31T18:30:00.000Z')).toBe('01/01/2027');
    expect(client.locale.formatDateTimeIST('2026-12-31T18:30:00.000Z')).toBe('01/01/2027 00:00');
    expect(client.locale.formatNumberIN(1234567)).toBe('12,34,567');
    expect(client.locale.formatPercentIN(18)).toBe('18%');
  });
});
