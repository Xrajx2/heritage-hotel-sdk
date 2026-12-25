# 5-Minute Demo Script — `@xrajx2/heritage-hotel-sdk`

**Total Duration:** 5 minutes (00:00 → 05:00)  
**Prep before recording:**

- Open two terminals inside `heritage-hotel-sdk/`.
- Start the mock server in **Terminal 1**: `npm run mock`
- Open the repo in VS Code (for autocomplete), plus browser tabs for:
  1. GitHub repo Actions tab (`https://github.com/Xrajx2/heritage-hotel-sdk/actions`)
  2. Live TypeDoc site (`https://xrajx2.github.io/heritage-hotel-sdk/`)
  3. `docs/ROLLBACK.md`

---

## 00:00 – 00:30 | Problem & SDK Intro (30 s)

**Say:**

> "Hi, I'm [EDIT: your name]. For my Stage 4 capstone I built and productionised `@xrajx2/heritage-hotel-sdk` — a strictly typed, zero-dependency TypeScript SDK for a heritage hotel group's API in India. Every amount is integer paise on the wire, timestamps are ISO 8601 UTC, and India-locale formatting (`₹`, lakh/crore, IST `DD/MM/YYYY`) is built in by default."

**Show:** Repository overview in VS Code (`openapi/hotel-api.yaml`, `src/`, `mock/`, `docs/`).

---

## 00:30 – 01:05 | Install & Dual ESM/CJS Package Check (35 s)

**Run (Terminal 2):**

```bash
# Once v0.1.0 is published to npm:
npm install @xrajx2/heritage-hotel-sdk

# Pre-publish clean-room demo using packed tarball:
npm run pack:check
```

**Say:**

> "It ships dual ESM and CJS builds with bundled `.d.ts` and `.d.cts` declarations, targeting Node 20+, with a strict `files` whitelist and `exports` map for both the main client and the tree-shakeable `/locale` entry point."

---

## 01:05 – 01:55 | Typed Experience & Autocomplete (50 s)

**Show:** Open `examples/01-search-availability.ts` in VS Code and type `client.` to demonstrate autocomplete for `properties`, `rooms`, `availability`, `rates`, `bookings`, `guests`, `payments`, and `locale`.

**Run:**

```bash
npx tsx examples/01-search-availability.ts
```

**Say:**

> "Every resource method, request payload, and response type is fully typed with JSDoc. Notice we passed `30/12/2026` in DD/MM/YYYY format — the SDK normalizes date-only stay inputs safely without midnight timezone shift."

---

## 01:55 – 02:45 | India-Locale Formatting (50 s)

**Run:**

```bash
npx tsx examples/04-india-formatting.ts
```

**Say:**

> "Our core constraint is India-locale correctness: `formatINR(123456750)` gives `₹12,34,567.50` with 3-2-2 lakh/crore grouping; `formatINRCompact` supports English, Hindi (`लाख`), and Gujarati (`લાખ`/`કરોડ`). GST splits cleanly into CGST + SGST integer paise with zero float drift. And `2026-12-31T18:30:00.000Z` renders cleanly as `01/01/2027 00:00` IST."

---

## 02:45 – 03:40 | Errors, Retries & Idempotent Booking (55 s)

**Run:**

```bash
npx tsx examples/03-handle-errors.ts
npx tsx examples/02-create-booking.ts
```

**Say:**

> "In example 3, the mock server injects a transient `429` error. The SDK's retry engine catches it, applies exponential backoff with jitter, fires the PII-safe `onRetry` hook, and succeeds. Missing resources throw typed `NotFoundError` with the server `requestId`. In example 2, sending the booking twice with the same `Idempotency-Key` returns the exact same booking ID — preventing double charges."

---

## 03:40 – 04:15 | CI Pipeline & Coverage (35 s)

**Show:** Browser tab — GitHub Actions (`CI` workflow green on Node 20 & 22 + `gitleaks` secret scan).  
_(Optional local proof)_:

```bash
npm run test:coverage
```

**Say:**

> "Every push and PR runs ESLint, Prettier, strict TypeScript typechecking, Vitest unit + integration tests against the live mock server (42 tests, 95% statement coverage), dual build, package check, and `gitleaks` secret scanning. Tagging `v0.1.0` automatically publishes to npm with provenance and creates a GitHub Release."

---

## 04:15 – 04:40 | Generated Docs Site (25 s)

**Show:** Browser tab — `https://xrajx2.github.io/heritage-hotel-sdk/` (deployed via GitHub Actions Pages workflow). Click into `HotelClient` and the `locale` module to show JSDoc and linked architecture docs.

---

## 04:40 – 05:00 | Monitoring & Rollback Plan (20 s)

**Show:** `.github/workflows/smoke-test.yml` and `docs/ROLLBACK.md`.

**Say:**

> "After release, a daily GitHub Actions smoke test installs the published package from npm into a clean directory, tests both ESM and CJS against the mock server, and auto-opens a GitHub Issue on failure. If a bad release ever ships, our rollback runbook moves the `latest` dist-tag back to the last good version, deprecates the bad one, and ships a patched release. Thank you!"
