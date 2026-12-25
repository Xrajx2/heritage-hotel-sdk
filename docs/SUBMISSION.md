# Stage 4 Submission Pack — `@xrajx2/heritage-hotel-sdk`

**Author:** Khemrajsinh Raj (`Xrajx2`)  
**Package:** `@xrajx2/heritage-hotel-sdk@0.1.0`  
**Date:** 25/12/2026 (IST)  
**License:** MIT

---

## Live URLs

| Resource                      | URL                                                              |
| ----------------------------- | ---------------------------------------------------------------- |
| Live Docs (GitHub Pages)      | https://xrajx2.github.io/heritage-hotel-sdk/                     |
| Published npm Package         | https://www.npmjs.com/package/@xrajx2/heritage-hotel-sdk         |
| GitHub Repository             | https://github.com/Xrajx2/heritage-hotel-sdk                     |
| GitHub Release (`v0.1.0`)     | https://github.com/Xrajx2/heritage-hotel-sdk/releases/tag/v0.1.0 |
| npm Provenance (Sigstore Log) | https://search.sigstore.dev/?logIndex=4581672426                 |

## Verified CI & Operations Runs

| Workflow                     | Result  | Run URL                                                               |
| ---------------------------- | ------- | --------------------------------------------------------------------- |
| CI (Node 20 & 22 + gitleaks) | Success | https://github.com/Xrajx2/heritage-hotel-sdk/actions/runs/51737646289 |
| Deploy Docs to GitHub Pages  | Success | https://github.com/Xrajx2/heritage-hotel-sdk/actions/runs/51737646144 |
| Release & Publish (`v0.1.0`) | Success | https://github.com/Xrajx2/heritage-hotel-sdk/actions/runs/51739526212 |
| Published Package Smoke Test | Success | https://github.com/Xrajx2/heritage-hotel-sdk/actions/runs/51745288808 |

- **Resolved transient issue:** [Issue #1 — Smoke test failure](https://github.com/Xrajx2/heritage-hotel-sdk/issues/1) (closed after confirming the first 404 was npm's post-publish processing delay and the rerun passed).

## Quick Verification & Demo

```powershell
# Verify published version on npm
npm view @xrajx2/heritage-hotel-sdk version

# Install in a clean consumer directory
npm install @xrajx2/heritage-hotel-sdk

# Run the automated 5-minute demo against the published npm package
npm run demo
```

- **5-minute recording guide:** [scripts/demo.md](../scripts/demo.md)
- **Automated demo runner:** [scripts/run-demo.mjs](../scripts/run-demo.mjs)

## Quality Snapshot (`v0.1.0` CI Run)

- **Runtime dependencies:** `0`
- **Tests:** `11` test files, `44` tests passing (Node 20 & 22)
- **Coverage:** `95.09%` statements · `89.56%` branches · `99.05%` functions · `95.09%` lines
- **Checks in CI:** ESLint, Prettier, strict TypeScript (`tsc --noEmit`), Vitest coverage, dual ESM/CJS build (`tsup`), `npm pack --dry-run`, changelog release-notes extraction guard, and `gitleaks` secret scan.

## Documentation & Runbooks

- [README.md](../README.md) — Overview, install, usage, scripts, and release guide
- [openapi/hotel-api.yaml](../openapi/hotel-api.yaml) — OpenAPI 3.1 contract
- [docs/DESIGN.md](./DESIGN.md) — Architecture & design decisions
- [docs/VERSIONING.md](./VERSIONING.md) — Semantic versioning & deprecation policy
- [docs/SECRETS.md](./SECRETS.md) — Secrets handling & token rotation guide
- [docs/MONITORING.md](./MONITORING.md) — Scheduled smoke test & alerting setup
- [docs/ROLLBACK.md](./ROLLBACK.md) — Incident & npm dist-tag rollback runbook
- [docs/RETROSPECTIVE.md](./RETROSPECTIVE.md) — Stage 4 capstone retrospective
- [CHANGELOG.md](../CHANGELOG.md) — Release history

## Demo Video

Demo video: <PASTE LINK HERE>

## What did you do?

I built and published `@xrajx2/heritage-hotel-sdk@0.1.0` (MIT, zero runtime dependencies), a TypeScript SDK for a heritage hotel group API in India. It provides typed resources for properties, rooms, availability, rates, bookings, guests, and payments, with typed errors, exponential-backoff retries, idempotent bookings, and API key redaction. India-locale support (`@xrajx2/heritage-hotel-sdk/locale`) covers integer paise math with CGST/SGST splits, ₹ lakh/crore grouping, IST `DD/MM/YYYY` dates, and English/Hindi/Gujarati messages. The latest CI run passes 44 tests across 11 files on Node 20 and 22 (95.09% statements, 89.56% branches, 99.05% functions, 95.09% lines) plus lint, format, typecheck, build, tarball check, release-notes guard, and `gitleaks`. It publishes with npm provenance, deploys GitHub Pages docs, runs a daily published-package smoke test, and includes monitoring and rollback guides. Repo: https://github.com/Xrajx2/heritage-hotel-sdk | Docs: https://xrajx2.github.io/heritage-hotel-sdk/ | npm: https://www.npmjs.com/package/@xrajx2/heritage-hotel-sdk
