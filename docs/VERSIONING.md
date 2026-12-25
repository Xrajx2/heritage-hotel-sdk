# Versioning Policy — `@xrajx2/heritage-hotel-sdk`

This package follows [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html) (`MAJOR.MINOR.PATCH`), managed with [Changesets](https://github.com/changesets/changesets).

Initial release: **`0.1.0`**. While on `0.x.y`, breaking changes bump the **minor** version and additive changes/fixes bump the **patch** version. Starting at `1.0.0`, the table below applies strictly.

## Classification Matrix

| Change Type                      | Bump    | Examples in This SDK                                                                                                                                                                                                                                                                                        |
| -------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Breaking Change**              | `MAJOR` | Removing or renaming a resource/method (`client.bookings.cancel`), changing a parameter from optional to required, removing an exported TypeScript type, changing wire units (paise → rupees), changing `formatINR()` default output format, dropping support for Node 20, changing error class inheritance |
| **Backwards-Compatible Feature** | `MINOR` | Adding a new API resource (e.g., `client.invoices`), adding an optional config field or method parameter, adding a new locale code (e.g., `mr`, `ta`), adding a new non-breaking helper to `@xrajx2/heritage-hotel-sdk/locale`, adding a new optional field to a response type                              |
| **Backwards-Compatible Fix**     | `PATCH` | Bug fixes in retry jitter or IST midnight handling, tightening redaction regexes, fixing JSDoc/TypeDoc comments, dependency/security updates that do not alter public types, internal refactors with identical behavior                                                                                     |

## Deprecation Policy

1. Mark deprecated methods/types with `@deprecated` JSDoc explaining the replacement and removal version.
2. Keep deprecated APIs working for at least **one minor release** before removal in a major release.
3. Call out every deprecation prominently in `CHANGELOG.md` and the GitHub Release notes.

## Release Workflow

Releases are published by pushing a `vX.Y.Z` tag; see [SECRETS.md](./SECRETS.md) for the one-time `NPM_TOKEN` setup.

```bash
# 1. Record the change intent (updates CHANGELOG.md & version in step 2)
npm run changeset

# 2. Bump package.json version and update CHANGELOG.md
npm run version-packages

# 3. Run full verification suite (includes changelog notes extraction check)
npm run release:check

# 4. Commit, tag, and push (triggers .github/workflows/release.yml)
git add .
git commit -m "chore(release): vX.Y.Z"
git tag vX.Y.Z
git push origin main --tags
```

After pushing the tag:

5. Watch **Actions → Release & Publish** until npm publish (with provenance) and GitHub Release creation succeed.
6. Verify on npm (`npm view @xrajx2/heritage-hotel-sdk version dist-tags`) and trigger **Actions → Published Package Smoke Test**.
