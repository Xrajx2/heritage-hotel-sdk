# Capstone Retrospective — `@xrajx2/heritage-hotel-sdk`

**Author:** `[EDIT: Your Name]`  
**Date:** 25/12/2026 (IST)  
**Repository:** [Xrajx2/heritage-hotel-sdk](https://github.com/Xrajx2/heritage-hotel-sdk)

---

## What Went Well

- **Clean wire-contract-first design:** Starting with `openapi/hotel-api.yaml` and a zero-dependency Node `http` mock server (`mock/server.mjs`) made integration tests fast, deterministic, and portable to CI without Docker or heavy third-party mock tooling.
- **Integer paise & fixed-offset IST from day one:** Eliminating floating-point math across pricing, GST splits, and `allocatePaise()` prevented rounding bugs completely. Handling `YYYY-MM-DD` stay dates separately from UTC timestamps prevented midnight drift bugs across New Year and leap-day boundaries.
- **Test-caught edge case:** Writing unit tests for pre-aborted `AbortSignal` objects immediately caught that `HttpClient.request()` was invoking `fetch` before checking `options.signal.aborted`. Fixing it early made cancellation fail fast without unnecessary network calls.
- **Production readiness:** Dual ESM/CJS builds, 95% statement coverage across 42 unit + integration tests, `gitleaks` scanning, automated TypeDoc deployment to GitHub Pages, scheduled npm smoke tests, and a concrete rollback runbook turned a library exercise into a shippable package.
- `[EDIT: Add one personal highlight from building or testing this capstone.]`

## What I Would Change

- **OpenAPI schema-driven validation:** Right now the mock server validates payloads manually rather than generating runtime validators directly from `openapi/hotel-api.yaml`. On a real multi-team API, generating TypeScript types and validators from the OpenAPI spec (e.g., `openapi-typescript`) would eliminate spec/SDK drift.
- **Branch coverage on resource optional branches:** Overall branch coverage sits at ~89.5%, with a few untouched fallback branches in `src/utils/http.ts` and `src/resources/payments.ts`. Adding targeted tests for non-JSON error bodies and date-filtered payment summaries would push branch coverage over 95%.
- **True `package.json` `exports` smoke test in Node 20 as well:** Our scheduled smoke test currently runs on Node 22; expanding it to a Node 20/22 matrix catches engine-specific resolution differences sooner.
- `[EDIT: Add one design decision or workflow habit you would approach differently next time.]`

## What I Learned

- **SDK reliability is about safe defaults:** Retrying `POST` blindly creates duplicate hotel bookings; requiring `idempotencyKey` before retrying non-idempotent methods is a small rule with massive real-world impact.
- **India-locale nuances go beyond `₹`:** Lakh/crore rounding boundaries (like `99.999 lakh` promoting to `1 crore`), `CGST`/`SGST` odd-paisa remainder allocation, and ICU inconsistencies across Node builds all required careful edge-case handling and tests.
- **Observability without leaking data:** Emitting metadata-only hook events (`requestId`, `path`, `status`, `durationMs`) and scrubbing API keys in error constructors keeps logs debuggable without exposing credentials or guest PII.
- `[EDIT: Add 1–2 sentences on the biggest technical takeaway for you personally.]`

## Risks & Next Steps

| Risk                                                       | Mitigation / Next Step                                                                  |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Drift between real backend API and OpenAPI spec            | Introduce contract tests against staging and automate type generation from OpenAPI      |
| `NPM_TOKEN` expiry (90-day rotation)                       | Add calendar reminder or migrate to npm Trusted Publishing (OIDC) without static tokens |
| Missing `package.json` subpath test for CJS older bundlers | Add bundler compatibility check (`publint` / `attw`) in CI                              |
| Single-maintainer bus factor                               | Document release checklist and invite reviewer sign-off on `v1.0.0`                     |

**Immediate next step:** Add `NPM_TOKEN` in GitHub repository secrets, push tag `v0.1.0` to publish with provenance, record the 5-minute demo using `scripts/demo.md`, and submit the final links.
