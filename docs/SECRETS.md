# Secrets Management Guide

This repository contains **zero real secrets**. All workflows and local scripts read credentials from environment variables or GitHub Actions Secrets.

## Required GitHub Actions Secrets

| Secret Name    | Purpose                                                   | Required For                                                            | Scope                                                                 |
| -------------- | --------------------------------------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `NPM_TOKEN`    | Authenticates `npm publish --provenance --access public`  | `.github/workflows/release.yml` (tag `v*.*.*`)                          | Granular access token for `@xrajx2/heritage-hotel-sdk` (Read & Write) |
| `GITHUB_TOKEN` | Built-in ephemeral token provided automatically by GitHub | CI (`gitleaks`), Release notes, Smoke-test issue creation, Pages deploy | Auto-scoped per workflow `permissions:` block                         |

> **Security rule:** Never paste `NPM_TOKEN` or any API key into source files, `.env` committed to Git, PR descriptions, chat messages, or CI logs.

## How to Create an npm Automation Token

1. Sign in to [npmjs.com](https://www.npmjs.com/) with the `xrajx2` account (with 2FA enabled).
2. Click your profile avatar → **Access Tokens** → **Generate New Token** → **Granular Access Token**.
3. Configure the token:
   - **Token name**: `heritage-hotel-sdk-github-actions`
   - **Expiration**: 90 days (recommended)
   - **Packages and scopes**: Select **Read and write** scoped to `@xrajx2/heritage-hotel-sdk` (or _All packages_ for the first publish before the package exists on npm).
   - **Bypass 2FA for automation**: Enabled (required for non-interactive CI publishing).
4. Copy the generated token immediately (it is shown only once).

## How to Store It in GitHub Actions

1. Open `https://github.com/Xrajx2/heritage-hotel-sdk/settings/secrets/actions`.
2. Click **New repository secret**.
3. Set **Name** to `NPM_TOKEN` and paste the token into **Secret**.
4. Click **Add secret**.

## Rotation Schedule & Procedure

- Rotate `NPM_TOKEN` every **90 days** or immediately after any suspected exposure or maintainer offboarding.
- Rotation steps:
  1. Generate a new granular automation token on npmjs.com.
  2. Update `NPM_TOKEN` in GitHub repository secrets.
  3. Trigger a dry-run verification or next release tag.
  4. **Revoke** the old token on npmjs.com.

## Local Development Configuration

Copy `.env.example` to `.env` (which is git-ignored) for local mock testing:

```bash
cp .env.example .env
```

Never commit `.env`. The CI workflow runs `gitleaks` on the full git history on every push and pull request.
