/**
 * Example 3: Handle typed SDK errors, observe retries, and inspect safe telemetry events.
 *
 * Run against the local mock server:
 *   Terminal 1: npm run mock
 *   Terminal 2: npx tsx examples/03-handle-errors.ts
 */
import { AuthError, HotelClient, NotFoundError, RateLimitError, ValidationError } from '../src';

async function main() {
  const client = new HotelClient({
    apiKey: process.env.HOTEL_API_KEY ?? 'mock-dev-key-placeholder',
    baseUrl: process.env.HOTEL_API_BASE_URL ?? 'http://localhost:4010/v1',
    retries: { maxRetries: 2, baseDelayMs: 50, maxDelayMs: 500, jitterFactor: 0.2 },
    hooks: {
      onRetry: (event) => {
        console.log(
          `[hook:retry] ${event.method} ${event.path} attempt=${event.nextAttempt} delayMs=${event.delayMs} reason=${event.reason}`,
        );
      },
      onError: (event) => {
        console.log(
          `[hook:error] ${event.errorName} (${event.errorCode}) requestId=${event.requestId}`,
        );
      },
    },
  });

  // 1) Transient 429 automatically retried and succeeds
  const property = await client.properties.get('prop_jaipur_haveli', {
    headers: { 'x-mock-fault': '429:1' },
  });
  console.log(`Recovered after retry: ${property.name}`);

  // 2) Missing resource throws NotFoundError
  try {
    await client.properties.get('prop_unknown');
  } catch (err) {
    if (err instanceof NotFoundError) {
      console.log(`Caught NotFoundError (requestId=${err.requestId}): ${err.message}`);
    } else if (err instanceof AuthError || err instanceof ValidationError) {
      console.log(`Unexpected client error: ${err.message}`);
    } else if (err instanceof RateLimitError) {
      console.log(`Still rate limited; wait ${err.retryAfterMs}ms`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
