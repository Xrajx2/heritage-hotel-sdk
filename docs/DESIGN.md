# Architecture & Design — `@xrajx2/heritage-hotel-sdk`

## 1. Overview

`@xrajx2/heritage-hotel-sdk` is a strict TypeScript, zero-runtime-dependency client SDK for the Heritage Hotel Group India REST API (`openapi/hotel-api.yaml`). It targets Node.js 20+ and ships dual ESM and CJS builds with bundled TypeScript declarations.

## 2. Architecture

```text
HotelClient
 ├── properties    (PropertiesResource)
 ├── rooms         (RoomsResource)
 ├── availability  (AvailabilityResource)
 ├── rates         (RatesResource)
 ├── bookings      (BookingsResource)
 ├── guests        (GuestsResource)
 ├── payments      (PaymentsResource)
 └── locale        (formatINR, formatDateIST, formatNumberIN, t, ...)
        │
        ▼
    HttpClient (src/utils/http.ts)
     ├── Auth injection (X-API-Key) + redaction
     ├── Timeout & AbortSignal composition
     ├── Retry engine (exp backoff + jitter, idempotency guard)
     ├── Observability hooks (onRequest, onResponse, onError, onRetry)
     └── Error mapper (typed HotelSdkError subclasses)
```

All HTTP transport goes through the standard Fetch API (`globalThis.fetch`) or a caller-provided `fetch` implementation, making the SDK easy to test and runtime-agnostic.

## 3. Public API Surface

| Entry Point                         | Exports                                                                                                                                         |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `@xrajx2/heritage-hotel-sdk`        | `HotelClient`, all resource classes, typed error hierarchy, all domain/config types, pagination & redaction utilities, and India locale helpers |
| `@xrajx2/heritage-hotel-sdk/locale` | Tree-shakeable India locale module (money in paise, IST dates, Indian digit grouping, `en`/`hi`/`gu` i18n)                                      |

Resource methods return strongly typed promises. List endpoints expose both `list(params)` (single page) and `listAll(params)` (`AsyncIterable<T>` auto-paginator).

## 4. Wire Contract & Error Model

- **Money**: Integer **paise** on the wire (`₹12,345.50` = `1234550`). No floating-point currency anywhere in the API or arithmetic helpers.
- **Dates**: Date-time fields are ISO 8601 UTC strings. Hotel stay dates (`checkIn`, `checkOut`) are date-only `YYYY-MM-DD` strings to avoid timezone drift across midnight.
- **Pagination**: `{ data: T[], pagination: { page, pageSize, totalItems, totalPages, hasNextPage } }`.
- **Errors**: All API errors share `{ error: { code, message, requestId, timestamp, details? } }` and map to typed subclasses of `HotelSdkError`:
  - `401 / 403` → `AuthError`
  - `400 / 422` → `ValidationError`
  - `404` → `NotFoundError`
  - `429` → `RateLimitError` (includes `retryAfterMs`)
  - `5xx` → `ServerError`
  - Network failure / abort / timeout → `NetworkError` (`TimeoutError` extends `NetworkError`)
- **Secret & PII Safety**: API keys are redacted from error messages, details, and hook payloads. Observability hooks omit request/response bodies and strip sensitive guest fields (`email`, `phone`, `fullName`, `address`, IDs) before emitting metadata.

## 5. Retry & Idempotency Policy

- Retries use exponential backoff with jitter: `min(maxDelayMs, baseDelayMs * 2^attempt) * jitter`, respecting `Retry-After` on `429`.
- Retried conditions: network/timeout errors, HTTP `429`, and HTTP `5xx`.
- Safety rule: `GET`/`HEAD`/`OPTIONS`/`PUT`/`DELETE` are retried automatically. `POST`/`PATCH` are **never** retried unless the caller provides an `idempotencyKey`.

## 6. India Locale Approach

India-specific formatting is built into `src/locale/` and used by default:

1. **INR Money (`src/locale/money.ts`)**: `formatINR()` outputs Indian lakh/crore grouping (`₹12,34,567.50`); `formatINRCompact()` outputs `₹12.35 lakh` / `₹1.2 crore`; safe integer paise arithmetic prevents floating-point rounding bugs.
2. **IST Dates (`src/locale/dates.ts`)**: Converts UTC ISO timestamps to fixed-offset IST (`Asia/Kolkata`, UTC+05:30, no DST) and renders `DD/MM/YYYY` and `DD/MM/YYYY HH:mm`. Parses `DD/MM/YYYY` with strict calendar validation (leap days, month lengths).
3. **Numbers (`src/locale/numbers.ts`)**: Uses `Intl.NumberFormat('en-IN')` with a custom deterministic Indian grouping fallback.
4. **i18n (`src/locale/i18n.ts`)**: Small catalog supporting `en`, `hi`, and `gu` so error messages and compact unit labels are never hard-coded.

## 7. Versioning Policy

The package follows Semantic Versioning (`0.1.0` initial release). Breaking API/type changes increment major (or minor while `< 1.0.0`), additive features increment minor, and fixes increment patch. See [VERSIONING.md](./VERSIONING.md) for the full matrix.
