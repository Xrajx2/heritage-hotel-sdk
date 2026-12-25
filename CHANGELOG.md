# Changelog

All notable changes to `@xrajx2/heritage-hotel-sdk` will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-25

### Added

- OpenAPI 3.1 specification (`openapi/hotel-api.yaml`) covering properties, rooms, room types, availability search, rate plans/quotes, bookings lifecycle, guests, and payment summaries.
- Zero-dependency local mock server (`mock/server.mjs`) with Indian heritage hotel seed data, integer paise pricing, GST breakdowns, `Idempotency-Key` replay cache, pagination, and fault-injection headers (`429`, `500`, `timeout`).
- `HotelClient` with typed resources (`properties`, `rooms`, `availability`, `rates`, `bookings`, `guests`, `payments`), environment variable fallbacks (`HOTEL_API_KEY`, `HOTEL_API_BASE_URL`, `HOTEL_API_LOCALE`), and custom `fetch` support.
- Typed error hierarchy (`HotelSdkError`, `AuthError`, `ValidationError`, `NotFoundError`, `RateLimitError`, `ServerError`, `NetworkError`, `TimeoutError`) with request IDs and automatic API key redaction.
- Resilient HTTP transport with exponential backoff + jitter retries, `Retry-After` handling, idempotency safety guard for `POST`/`PATCH`, timeouts, `AbortSignal` support, and auto-pagination async iterators (`listAll`).
- PII-safe observability hooks (`onRequest`, `onResponse`, `onError`, `onRetry`).
- India-locale module (`@xrajx2/heritage-hotel-sdk/locale`):
  - Integer paise arithmetic, `formatINR()`, `formatINRCompact()`, `parseINR()`, `calculateGST()`, `allocatePaise()`.
  - Fixed-offset IST (`Asia/Kolkata`) date conversion, `formatDateIST()`, `formatDateTimeIST()`, `parseDateIST()`, `istDateToUTC()`, date-only stay handling, `calculateNights()`.
  - Indian digit grouping (`formatNumberIN()` with custom fallback, `formatPercentIN()`, `parseNumberIN()`).
  - Lightweight i18n message catalog (`en`, `hi`, `gu`).
- Unit and integration test suite using Vitest with HTML coverage reporting (95% statement coverage).
- TypeDoc documentation generator, runnable examples, GitHub Actions CI/release/Pages/smoke-test workflows, and operational runbooks (`DESIGN`, `VERSIONING`, `SECRETS`, `MONITORING`, `ROLLBACK`, `RETROSPECTIVE`).
