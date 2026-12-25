# Rollback Runbook — `@xrajx2/heritage-hotel-sdk`

Use this runbook whenever a newly published version introduces a regression, broken build/exports, or security defect.

> **Important:** npm prevents unpublishing packages older than 72 hours (and unpublishing breaks downstream lockfiles). **Always prefer `npm deprecate` + moving the `latest` dist-tag + shipping a patched release.**

## 1. Quick Decision Matrix

| Severity             | Example                                                              | Action                                                                |
| -------------------- | -------------------------------------------------------------------- | --------------------------------------------------------------------- |
| **SEV-1 (Critical)** | Broken ESM/CJS import, leaked secret, data-corrupting money/date bug | Immediately move `latest` dist-tag back AND deprecate the bad version |
| **SEV-2 (Major)**    | Retry bug, broken resource method affecting some callers             | Deprecate bad version, prepare hotfix patch within 4 hours            |
| **SEV-3 (Minor)**    | Typo in JSDoc or non-critical edge case                              | Fix forward in next scheduled patch release                           |

## 2. Step-by-Step Rollback Commands

Replace `<BAD_VERSION>` (e.g., `0.2.0`) and `<GOOD_VERSION>` (e.g., `0.1.0`).

```bash
# Step 1: Confirm currently published versions and dist-tags
npm view @xrajx2/heritage-hotel-sdk versions dist-tags

# Step 2: Move the `latest` dist-tag back to the last known good version
npm dist-tag add @xrajx2/heritage-hotel-sdk@<GOOD_VERSION> latest

# Step 3: Deprecate the bad version with a clear reason and safe target
npm deprecate @xrajx2/heritage-hotel-sdk@<BAD_VERSION> \
  "Known issue: <brief reason>. Please use <GOOD_VERSION> or later."

# Step 4: Verify npm registry state immediately
npm view @xrajx2/heritage-hotel-sdk dist-tags
npm view @xrajx2/heritage-hotel-sdk@<BAD_VERSION> deprecated

# Step 5: Verify the smoke test passes against <GOOD_VERSION>
# (Or trigger via GitHub Actions workflow_dispatch with package_version=<GOOD_VERSION>)
gh workflow run smoke-test.yml -f package_version=<GOOD_VERSION>
```

## 3. Publish the Forward Fix (Patch Release)

```bash
# 1. Create a fix branch from the last good commit or revert the offending PR
git checkout main
git pull origin main
git revert <bad-commit-sha>

# 2. Record the patch change and bump version (e.g. 0.2.1)
npm run changeset
npm run version-packages

# 3. Run full verification suite
npm run release:check

# 4. Push commit & tag to trigger automated publish with provenance
git add .
git commit -m "fix: rollback regression from v<BAD_VERSION>"
git tag v<FIXED_VERSION>
git push origin main --tags
```

## 4. Communication & GitHub Release Update

1. Edit the GitHub Release notes for `v<BAD_VERSION>` to add a top banner:
   `> **⚠️ Deprecated:** This release has a known issue (<summary>). Install v<GOOD_VERSION> or v<FIXED_VERSION> instead.`
2. Comment on any open issues (including `smoke-test-failure`) with the workaround and ETA for the patched release.
3. Update the `v<FIXED_VERSION>` release notes with root cause and verification proof.

## 5. Rollback Checklist

- [ ] Confirmed bad version and last good version via `npm view`
- [ ] Re-pointed `latest` dist-tag to `<GOOD_VERSION>`
- [ ] Deprecated `<BAD_VERSION>` with actionable message
- [ ] Smoke test workflow passed on `<GOOD_VERSION>`
- [ ] GitHub Release notes updated for `<BAD_VERSION>`
- [ ] Consumers notified on relevant GitHub issues
- [ ] Patch fix PR merged, CI green, and `v<FIXED_VERSION>` published
- [ ] Post-incident report completed below

## 6. Post-Incident Report Template

```markdown
### Post-Incident Report: @xrajx2/heritage-hotel-sdk v<BAD_VERSION>

- **Date (IST)**: DD/MM/YYYY HH:mm IST
- **Severity**: SEV-1 / SEV-2 / SEV-3
- **Detected by**: Scheduled smoke test / Consumer issue / CI
- **Impact**: Who was affected and for how long
- **Timeline (IST)**:
  - HH:mm — Bad version published
  - HH:mm — Issue detected
  - HH:mm — `latest` dist-tag rolled back & version deprecated
  - HH:mm — Patch release `v<FIXED_VERSION>` published
- **Root Cause**:
- **Fix Applied**:
- **Follow-up Action Items** (tests / CI checks to prevent recurrence):
  - [ ] ...
```
