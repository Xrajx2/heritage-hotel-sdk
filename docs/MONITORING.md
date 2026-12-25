# Monitoring Guide — `@xrajx2/heritage-hotel-sdk`

Because an SDK runs inside consumers' applications rather than on our servers, monitoring combines **build/registry signals**, **synthetic smoke tests**, and **opt-in client-side observability hooks**.

## 1. Signals & Alert Thresholds

| Signal                                 | Source                                                                       | Normal Baseline                   | Warning Threshold                                       | Critical Threshold / Action                                                                       |
| -------------------------------------- | ---------------------------------------------------------------------------- | --------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| **Scheduled smoke test**               | `.github/workflows/smoke-test.yml` (daily at `06:00 UTC` / `11:30 IST`)      | Passing                           | 1 failure on manual run                                 | 1 scheduled failure → auto-opens GitHub Issue labeled `smoke-test-failure`; triage within 2 hours |
| **npm download trends**                | `https://api.npmjs.org/downloads/point/last-week/@xrajx2/heritage-hotel-sdk` | Steady or growing weekly installs | > 30% week-over-week drop                               | > 60% drop (investigate broken install, deprecation notice, or registry issue)                    |
| **GitHub issue rate**                  | Repository Issues (labeled `bug`)                                            | 0–1 / week                        | ≥ 3 bug reports in 48 hours                             | ≥ 2 reports referencing the same release version → evaluate rollback                              |
| **Error-class counts (consumer apps)** | `hooks.onError` in `HotelClient`                                             | < 1% of requests                  | `RateLimitError` > 2% or `ServerError` > 1% over 15 min | `AuthError` spike > 5% or `ServerError` > 5% over 5 min → page API/on-call team                   |
| **Retry rate**                         | `hooks.onRetry` in `HotelClient`                                             | < 2% of requests                  | > 5% over 15 min                                        | > 15% over 5 min (indicates upstream degradation or backoff storm)                                |
| **CI secret scan**                     | `gitleaks` job in `ci.yml`                                                   | 0 findings                        | —                                                       | ≥ 1 finding → block merge & rotate affected credential immediately                                |

## 2. Wiring Client-Side Observability Hooks

The SDK ships PII-safe hooks (`onRequest`, `onResponse`, `onError`, `onRetry`). Hook payloads **never** contain API keys, request/response bodies, or guest personal data.

```ts
import { HotelClient } from '@xrajx2/heritage-hotel-sdk';

const client = new HotelClient({
  apiKey: process.env.HOTEL_API_KEY,
  baseUrl: process.env.HOTEL_API_BASE_URL,
  hooks: {
    onResponse(event) {
      metrics.histogram('hotel_sdk.request_duration_ms', event.durationMs, {
        method: event.method,
        path: event.path,
        status: String(event.status),
      });
    },
    onError(event) {
      metrics.increment('hotel_sdk.errors', {
        error_name: event.errorName,
        error_code: event.errorCode,
        status: String(event.statusCode ?? 'network'),
      });
    },
    onRetry(event) {
      metrics.increment('hotel_sdk.retries', {
        method: event.method,
        reason: event.reason,
      });
    },
  },
});
```

## 3. Manual Health Checks

- Run the smoke test manually from GitHub Actions: **Actions → Published Package Smoke Test → Run workflow**.
- Check npm package metadata and dist-tags:

  ```bash
  npm view @xrajx2/heritage-hotel-sdk dist-tags versions
  ```
