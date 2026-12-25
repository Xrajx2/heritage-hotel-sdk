# Capstone Retrospective — `@xrajx2/heritage-hotel-sdk`

**Author:** Khemrajsinh Raj  
**Date:** 25/12/2026 (IST)  
**Repository:** [Xrajx2/heritage-hotel-sdk](https://github.com/Xrajx2/heritage-hotel-sdk)  
**Release:** [`v0.1.0`](https://github.com/Xrajx2/heritage-hotel-sdk/releases/tag/v0.1.0) · [npm package](https://www.npmjs.com/package/@xrajx2/heritage-hotel-sdk) · [Live docs](https://xrajx2.github.io/heritage-hotel-sdk/)

---

## What Went Well

- **Fast, structured build with Antigravity:** I built the SDK with Antigravity from a prompt, starting from `openapi/hotel-api.yaml` and a zero-dependency Node `http` mock server (`mock/server.mjs`). Having a local mock server made integration tests fast, deterministic, and portable to CI with no external services.
- **Integer paise and fixed-offset IST from day one:** Keeping money in integer paise (with CGST/SGST odd-paisa allocation) and separating `YYYY-MM-DD` stay dates from UTC timestamps avoided rounding and midnight timezone-drift bugs.
- **Automated checks caught real issues early:** Pre-aborted `AbortSignal` unit tests caught a bug in `HttpClient.request()` before it shipped. On `main`, CI runs Node 20 and 22 with ESLint, Prettier, strict TypeScript, Vitest (11 test files, 44 tests, 95.09% statements / 89.56% branches / 99.05% functions), build, `npm pack --dry-run`, changelog extraction, and `gitleaks`.
- **End-to-end release pipeline is now live:** `@xrajx2/heritage-hotel-sdk@0.1.0` is published on npm with Sigstore provenance, the GitHub Release and GitHub Pages docs are live, and the **Published Package Smoke Test** passes against the real registry package.

## What I Would Change

- **Test the release path and packed tarball before tagging:** During review, we found a bug in `.github/workflows/release.yml` where the release-notes step crashed due to regex escaping and ran _after_ `npm publish`. Commit `0512602` replaced it with `scripts/extract-release-notes.mjs`, moved it before publish, and added a CI guard plus unit tests. Next time I will dry-run every release step in CI before creating a tag.
- **Check subpath exports with `attw` in CI from the start:** Running `attw` uncovered a `node10` resolution problem for the `/locale` subpath, fixed in commit `77c63fa` with a `locale/package.json` shim and `typesVersions`. Adding `attw` / `publint` directly to CI will catch packaging regressions automatically.
- **Verify npm token scopes ahead of time:** Creating the npm granular access token took several attempts — first setting organization permissions to read/write despite having no organizations, and later creating a stage-only token instead of publish permission. I would verify the minimal required scope before starting release day.
- **Close remaining branch coverage and schema drift:** Generating types and mock validators from `openapi/hotel-api.yaml`, raising branch coverage above 95% (currently 89.56%), and running the smoke test on both Node 20 and 22 would tighten reliability further.

## What I Learned

- **Secrets hygiene is non-negotiable:** I accidentally exposed an npm token once in a screenshot. I deleted and rotated it immediately and documented the full handling and 90-day rotation process in [docs/SECRETS.md](./SECRETS.md). Credentials must never go into screenshots, chat, source files, or Git history.
- **Packaging and release scripts are production code:** A working test suite does not guarantee a working release. Validating release-note extraction before `npm publish`, checking the packed tarball across module-resolution modes (`node10`, ESM, CJS), and accounting for npm's post-publish processing delay (which caused the first smoke test run to return 404 before passing on rerun) are all essential.
- **Safe defaults make SDKs trustworthy:** Requiring an `idempotencyKey` before retrying `POST`/`PATCH`, handling lakh/crore boundaries (`99.999 lakh` → `1 crore`), and scrubbing API keys from error messages and hook payloads prevent hard-to-debug failures for consumers.

## Risks & Next Steps

| Risk                                      | Mitigation / Next Step                                                                             |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Static `NPM_TOKEN` (90-day expiry / leak) | Use finer-grained tokens scoped only to this package, then move to npm Trusted Publishing (OIDC)   |
| Spec/SDK drift with a real backend        | Generate TypeScript types/validators from `openapi/hotel-api.yaml` and run contract tests          |
| Packaging regressions on older resolvers  | Add `attw` / `publint` checks to `.github/workflows/ci.yml` and expand smoke tests to Node 20 & 22 |
| Limited endpoint coverage                 | Add more hotel API resources (e.g., cancellations, invoices, webhooks) as the API grows            |
