# `@xrajx2/heritage-hotel-sdk`

[![CI](https://github.com/Xrajx2/heritage-hotel-sdk/actions/workflows/ci.yml/badge.svg)](https://github.com/Xrajx2/heritage-hotel-sdk/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/@xrajx2/heritage-hotel-sdk)](https://www.npmjs.com/package/@xrajx2/heritage-hotel-sdk)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Docs](https://img.shields.io/badge/docs-GitHub%20Pages-blue)](https://xrajx2.github.io/heritage-hotel-sdk/)

Strictly typed, zero-runtime-dependency TypeScript SDK for the **Heritage Hotel Group India API**, designed for Node.js 20+ with dual **ESM + CJS** builds and built-in **India-locale formatting** (`₹` paise, lakh/crore grouping, IST `DD/MM/YYYY`, GST breakdowns, and `en`/`hi`/`gu` i18n).

## Features

- **Full API coverage:** `properties`, `rooms` (and room types), `availability`, `rates` (with GST quotes), `bookings` (create, get, modify, cancel), `guests`, and `payments.getSummary()`.
- **India-locale first:**
  - Money stored as **integer paise** on the wire (never floats) with `formatINR()`, `formatINRCompact()`, `parseINR()`, `calculateGST()`, and `allocatePaise()`.
  - Dates converted between ISO 8601 UTC and fixed-offset **IST (`Asia/Kolkata`)** (`DD/MM/YYYY` and `DD/MM/YYYY HH:mm`), with timezone-safe date-only handling for `checkIn`/`checkOut`.
  - Indian digit grouping via `formatNumberIN()` (with deterministic fallback) and `formatPercentIN()`.
  - Lightweight i18n message catalog (`en`, `hi`, `gu`) — zero hard-coded user-facing strings.
- **Production-hardened HTTP transport:**
  - Typed error hierarchy (`AuthError`, `ValidationError`, `NotFoundError`, `RateLimitError`, `ServerError`, `NetworkError`, `TimeoutError`) with `requestId`.
  - Automatic retries with exponential backoff + jitter on network failures, `429` (`Retry-After`), and `5xx` — **never retries non-idempotent `POST`/`PATCH` without an `idempotencyKey`**.
  - Request timeouts, `AbortSignal` support, and auto-paginating async iterators (`listAll`).
  - Automatic API key redaction in errors, details, and logs.
  - PII-safe observability hooks (`onRequest`, `onResponse`, `onError`, `onRetry`).

## Quick Start

```bash
npm install @xrajx2/heritage-hotel-sdk
```

```ts
import {
  HotelClient,
  formatDateIST,
  formatINR,
  formatINRCompact,
} from '@xrajx2/heritage-hotel-sdk';

const client = new HotelClient({
  apiKey: process.env.HOTEL_API_KEY, // or omit to read HOTEL_API_KEY automatically
  baseUrl: process.env.HOTEL_API_BASE_URL ?? 'http://localhost:4010/v1',
});

// Search availability using IST DD/MM/YYYY dates
const availability = await client.availability.search({
  propertyId: 'prop_udaipur_palace',
  checkIn: '30/12/2026',
  checkOut: '02/01/2027',
  guests: 2,
});

for (const item of availability.results) {
  console.log(
    `${item.roomType.name}: ${formatINR(item.totalPaise)} (${formatINRCompact(item.totalPaise)})`,
  );
}

// Safe idempotent booking creation
const booking = await client.bookings.create(
  {
    propertyId: 'prop_udaipur_palace',
    roomTypeId: 'rt_maharaja_suite',
    guestId: 'gst_1001',
    checkIn: '30/12/2026',
    checkOut: '02/01/2027',
    guests: 2,
  },
  { idempotencyKey: 'booking-req-001' },
);

console.log(`Confirmed ${booking.id} — check-in ${formatDateIST(booking.checkIn)}`);
```

### Tree-Shakeable Locale Entry Point

```ts
import {
  formatINR,
  formatINRCompact,
  formatDateTimeIST,
  calculateGST,
} from '@xrajx2/heritage-hotel-sdk/locale';

formatINR(123_456_750); // "₹12,34,567.50"
formatINRCompact(123_500_000); // "₹12.35 lakh"
formatINRCompact(1_200_000_000, { locale: 'gu' }); // "₹1.2 કરોડ"
formatDateTimeIST('2026-12-31T18:30:00.000Z'); // "01/01/2027 00:00"
calculateGST(12_600_000, 18); // { cgstPaise: 1134000, sgstPaise: 1134000, ... }
```

## Run Locally with Mock Server

```bash
# 1. Install dev dependencies
npm install

# 2. Start the zero-dependency OpenAPI mock server
npm run mock

# 3. Run any runnable example in another terminal
npx tsx examples/01-search-availability.ts
npx tsx examples/02-create-booking.ts
npx tsx examples/03-handle-errors.ts
npx tsx examples/04-india-formatting.ts
```

## Development Scripts

| Command                 | Description                                                       |
| ----------------------- | ----------------------------------------------------------------- |
| `npm run mock`          | Start the local mock API server on `http://127.0.0.1:4010/v1`     |
| `npm run lint`          | Run ESLint across the repository                                  |
| `npm run format:check`  | Verify Prettier formatting                                        |
| `npm run typecheck`     | Run strict TypeScript typechecking                                |
| `npm test`              | Run unit and integration tests (mock server auto-started/stopped) |
| `npm run test:coverage` | Run tests and generate HTML coverage report in `coverage/`        |
| `npm run build`         | Build dual ESM + CJS outputs + `.d.ts`/`.d.cts` with `tsup`       |
| `npm run docs`          | Generate TypeDoc static site into `docs-site/`                    |
| `npm run pack:check`    | Preview files included in the published npm tarball               |
| `npm run check`         | Run lint, format check, typecheck, coverage tests, and build      |

## Documentation

- **API Reference (GitHub Pages):** [https://xrajx2.github.io/heritage-hotel-sdk/](https://xrajx2.github.io/heritage-hotel-sdk/)
- **OpenAPI 3.1 Spec:** [openapi/hotel-api.yaml](./openapi/hotel-api.yaml)
- **Architecture & Design:** [docs/DESIGN.md](./docs/DESIGN.md)
- **Versioning Policy:** [docs/VERSIONING.md](./docs/VERSIONING.md)
- **Secrets Management:** [docs/SECRETS.md](./docs/SECRETS.md)
- **Monitoring Guide:** [docs/MONITORING.md](./docs/MONITORING.md)
- **Rollback Runbook:** [docs/ROLLBACK.md](./docs/ROLLBACK.md)
- **5-Minute Demo Script:** [scripts/demo.md](./scripts/demo.md)
- **Capstone Retrospective:** [docs/RETROSPECTIVE.md](./docs/RETROSPECTIVE.md)
- **Changelog:** [CHANGELOG.md](./CHANGELOG.md)

## Releasing

Releases are published automatically by pushing a `vX.Y.Z` tag (see [docs/SECRETS.md](./docs/SECRETS.md) for the one-time `NPM_TOKEN` setup and [docs/VERSIONING.md](./docs/VERSIONING.md) for semver rules):

1. Update `CHANGELOG.md` (or run `npm run changeset` and `npm run version-packages`).
2. Bump `version` in `package.json` to match the changelog heading.
3. Run `npm run release:check` and commit the changes to `main`.
4. Tag and push: `git tag vX.Y.Z && git push origin main --tags`.
5. Watch the **Release & Publish** workflow in GitHub Actions.
6. Verify the package on npm (`npm view @xrajx2/heritage-hotel-sdk version`) and run the **Published Package Smoke Test** workflow.

## Assumptions

- No live backend API exists yet, so endpoints, GST slabs (12% / 18%), and sample heritage hotel properties (Udaipur, Jaipur, Jodhpur, Mysore, Kochi) are modeled in `openapi/hotel-api.yaml` and served by a zero-dependency local mock server (`mock/server.mjs`).
- Authentication uses an `X-API-Key` header; local mock requests default to `MOCK_API_KEY=mock-dev-key-placeholder`.
- All wire monetary values are integer paise (`1 INR = 100 paise`); GST splits evenly into CGST and SGST (intra-state booking assumption) with any odd 1 paisa assigned to SGST.
- Date-only fields (`checkIn`, `checkOut`) represent local property calendar dates in `YYYY-MM-DD` (SDK accepts `DD/MM/YYYY` too) and are never shifted across timezones.
- Releases are published by pushing a `vX.Y.Z` tag; see [docs/SECRETS.md](./docs/SECRETS.md) for the one-time `NPM_TOKEN` setup.

## License

[MIT](./LICENSE) © 2026 Khemrajsinh (Xrajx2)
