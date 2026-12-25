# 5-Minute Demo Script — `@xrajx2/heritage-hotel-sdk`

**Presenter:** Khemrajsinh Raj  
**Total Duration:** 5 minutes (00:00 → 05:00)  
**Published package:** `@xrajx2/heritage-hotel-sdk@0.1.0` (`https://www.npmjs.com/package/@xrajx2/heritage-hotel-sdk`)

## Prep Before Recording

1. Open one terminal in `heritage-hotel-sdk/` (for the automated live demo via `npm run demo`).
2. Keep a browser window open with these tabs:
   - npm package: `https://www.npmjs.com/package/@xrajx2/heritage-hotel-sdk`
   - GitHub Actions: `https://github.com/Xrajx2/heritage-hotel-sdk/actions`
   - Live TypeDoc site: `https://xrajx2.github.io/heritage-hotel-sdk/`
   - GitHub Release `v0.1.0`: `https://github.com/Xrajx2/heritage-hotel-sdk/releases/tag/v0.1.0`
   - `docs/ROLLBACK.md` in GitHub or VS Code

---

## Option A: One-Terminal Live Demo (Recommended)

From the repo root, run:

```powershell
npm run demo
```

`scripts/run-demo.mjs` automatically installs the **published** `@xrajx2/heritage-hotel-sdk@0.1.0` package from npm into a clean temporary folder, starts the local mock server, and pauses between sections (press **Enter** to advance). Pass `--no-pause` to run straight through.

## Option B: Manual Clean-Folder Install

To show a clean consumer install explicitly on camera:

```powershell
mkdir demo-heritage-sdk; cd demo-heritage-sdk
npm init -y
npm install @xrajx2/heritage-hotel-sdk
npm view @xrajx2/heritage-hotel-sdk version
```

---

## Minute-by-Minute Script

### 00:00 – 00:35 | Problem & Overview (35 s)

**Show:** Browser tab — npm package page (`https://www.npmjs.com/package/@xrajx2/heritage-hotel-sdk`), then brief glance at `openapi/hotel-api.yaml` and `src/` in VS Code.

**Say:**

> "Hi, I'm Khemrajsinh Raj. For my Stage 4 capstone I built and published `@xrajx2/heritage-hotel-sdk` — a zero-dependency TypeScript SDK for a heritage hotel group's API in India. Every monetary value is integer paise on the wire, timestamps are ISO 8601 UTC, and India-locale formatting (`₹`, lakh/crore, IST `DD/MM/YYYY`) is built in."

---

### 00:35 – 01:15 | Install Published Package & Start Demo (40 s)

**Run:** `npm run demo` (press Enter after Section 1 prints).

**Say:**

> "Here I'm running the demo runner, which installs the published `@xrajx2/heritage-hotel-sdk` package from npm into a clean temporary directory — just like an external consumer — starts our zero-dependency mock API server, and verifies the dual ESM/CJS package is live."

---

### 01:15 – 02:00 | Availability Search (45 s)

**Show:** Section 2 output in terminal.

**Say:**

> "First, we search room availability for Lake Pichola Royal Palace in Udaipur using `DD/MM/YYYY` stay dates (`30/12/2026` to `02/01/2027`). Date-only stay inputs avoid midnight timezone shift, and the SDK returns typed room results with nightly rates and totals formatted in INR paise and compact lakh/crore."

---

### 02:00 – 02:45 | Idempotent Booking & GST Breakdown (45 s)

**Show:** Section 3 output in terminal.

**Say:**

> "Next, we create a guest and submit a booking twice using the same `Idempotency-Key`. Both calls return the exact same booking ID, preventing duplicate charges. Notice the subtotal, CGST/SGST split in integer paise, and the IST creation timestamp."

---

### 02:45 – 03:30 | India-Locale Formatting (45 s)

**Show:** Section 4 output in terminal.

**Say:**

> "This section highlights the standalone `/locale` entry point: `formatINR` uses 3-2-2 lakh/crore grouping, `formatINRCompact` supports English, Hindi, and Gujarati, `calculateGST` and `allocatePaise` avoid floating-point drift, and `2026-12-31T18:30:00.000Z` converts accurately to `01/01/2027 00:00` IST."

---

### 03:30 – 04:05 | Errors, Retries & PII-Safe Hooks (35 s)

**Show:** Section 5 output in terminal.

**Say:**

> "When the mock server injects a transient `429`, the SDK applies exponential backoff with jitter, emits a PII-safe `onRetry` hook, and succeeds. When we request a missing property, it throws a typed `NotFoundError` with the server `requestId` and triggers `onError` — without leaking API keys."

---

### 04:05 – 04:35 | CI Pipeline, Release & Live Docs (30 s)

**Show:** Browser tabs — GitHub Actions (green CI on Node 20 & 22 + `gitleaks`, Release & Publish `v0.1.0` with provenance), then `https://xrajx2.github.io/heritage-hotel-sdk/`.

**Say:**

> "On every push, CI runs lint, formatting, typecheck, 44 tests across 11 files at 95.09% statement coverage, build, tarball check, release-notes extraction guard, and `gitleaks`. Pushing `v0.1.0` published to npm with Sigstore provenance and created the GitHub Release, while Pages deploys our TypeDoc site automatically."

---

### 04:35 – 05:00 | Monitoring, Smoke Test & Rollback (25 s)

**Show:** GitHub Actions **Published Package Smoke Test** run (`https://github.com/Xrajx2/heritage-hotel-sdk/actions/runs/51745288808`) and `docs/ROLLBACK.md`.

**Say:**

> "A scheduled smoke test installs `@xrajx2/heritage-hotel-sdk` from npm in a clean directory, checks ESM, CJS, and live mock requests, and opens an issue on failure — it actually caught npm's short processing delay on first publish before passing on rerun. If a bad version ever ships, `docs/ROLLBACK.md` documents shifting the `latest` dist-tag back, deprecating the bad version, and shipping a patch. Thank you!"
