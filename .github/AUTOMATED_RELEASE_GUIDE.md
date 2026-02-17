# Automated Release Pipeline

## Overview

Version numbers, changelogs, and releases are fully automated. The only manual steps are triggering promotion and approving the deployment in GitHub.

## Pipeline Flow

```
PR opened → PR title validated (conventional commit format)
           → Feature branch deployed to sandbox

PR merged to develop (squash-merge)
  └── Auto-deploy Dev → Auto-deploy Test

Promote to Stage (manual trigger)
  └── Version calculated → RC tag created (v1.2.0-rc1) → deploy-stage.yml
       └── Requires environment approval

Promote to Prod (manual trigger)
  └── GitHub Release created (v1.2.0) from latest RC → deploy-prod.yml
       └── Requires environment approval
```

## PR Title Format

PRs are squash-merged, so the **PR title becomes the commit message** on `develop`. The versioning system reads these commit messages at promotion time to calculate the next release version.

Format: `type(scope): description`

```
feat(BLD-123): Add new buyer agreement flow
fix(BLD-456): Correct docusign error mapping
chore: Update dependencies
refactor(BLD-519): Simplify auth middleware
feat!: Redesign auth flow                      ← breaking change (major bump)
```

- **Scope** is optional but recommended — use the Jira ticket number
- **Allowed types:** `feat`, `fix`, `chore`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `revert`
- `pr-checks.yml` validates the title format and description on every PR
- If validation fails, the bot comments directly on the PR with the expected format

### PR Description

A non-empty PR description is **required**. Even a single sentence helps reviewers understand the context. The check will fail if the description is blank.

### What about branch names?

Branch names have **zero effect** on versioning. Name branches however makes sense — `feature/`, `fix/`, `BLD-123`, anything. The system only reads the PR title when the PR is squash-merged.

### What if my PR has both a feature and a fix?

Pick the type that best describes the **primary purpose** of the PR. The version isn't calculated per-PR — it's calculated at promotion time by scanning **all** merged PRs since the last production release. The highest bump type across all those PRs wins.

Example: say these 4 PRs merged since the last prod release (`v1.2.0`):

```
fix(BLD-400): Fix docusign timeout          ← patch
fix(BLD-401): Handle null buyer email       ← patch
feat(BLD-402): Add agreement dashboard      ← minor  ← this one wins
chore: Update eslint config                 ← patch
```

At promotion time, the system sees `feat` outranks all the `fix` and `chore` commits → next version is **1.3.0**, not 1.2.1. Individual commits inside each PR are ignored — only the 4 PR titles matter.

## Versioning

| PR Title Prefix | Bump | Example |
|----------------|------|---------|
| `feat(...):`   | **Minor** (1.2.0 → 1.3.0) | New feature, new endpoint, new flow |
| `fix(...):`    | **Patch** (1.2.0 → 1.2.1) | Bug fix, error handling, correction |
| `feat!:` or `fix!:` | **Major** (1.2.0 → 2.0.0) | Breaking API change |
| `chore:`, `docs:`, `ci:`, etc. | **Patch** (default) | Dependencies, config, docs |

### Version Format by Environment

Assuming last prod release is `v1.2.0` and only `fix:` PRs have merged since:

| Environment | Format | Example |
|-------------|--------|---------|
| PR Branch | `{last_prod}-pr{N}.{run}` | `1.2.0-pr165.630` |
| Dev | `{computed}-dev.{run}` | `1.2.1-dev.631` |
| Test | `{computed}-test.{run}` | `1.2.1-test.632` |
| Stage | `{computed}-rc{N}` | `1.2.1-rc1` |
| Prod | `{computed}` | `1.2.1` |

If a `feat:` PR then merges, the computed version shifts to `1.3.0` for subsequent builds.

### RC Numbering

- First Stage promotion: `v1.2.1-rc1`
- Second promotion (more commits merged): `v1.2.1-rc2`
- If a `feat:` merges before the next promotion: `v1.3.0-rc1` (version recalculated)
- Prod promotion strips the RC suffix: `v1.2.1-rc2` → `v1.2.1`

## Promoting to Stage and Prod

1. Go to **Actions → "Release: Promote to Stage/Prod"**
2. Select `stage` or `prod`, optionally specify a commit SHA
3. Click **Run workflow**

The workflow calculates the version, generates a changelog with ticket numbers and diff links, creates the tag or GitHub Release, and triggers the deploy workflow. Environment approval is required before deployment proceeds.

Use **dry_run: true** to preview the version and changelog without creating any tags.

Promotions lock to a specific SHA at trigger time. New merges to `develop` don't affect in-flight promotions.

## Environment Visibility

- **Actions → "Release: What's Where Report"** — shows deployed versions and diffs across all environments. Runs daily at 9 AM ET and on-demand.
- **`/health` endpoint** — each environment reports its deployed version, commit SHA, and build time.

## Workflows

| Workflow | File | Trigger | Purpose |
|----------|------|---------|---------|
| PR Checks | `pr-checks.yml` | PR to develop | Validates PR title + description |
| Deploy Dev | `deploy-dev.yml` | Push to develop | Build + deploy to Dev |
| Deploy Test | `deploy-test.yml` | After Dev succeeds | Build + deploy to Test |
| Promote | `promote.yml` | Manual dispatch | Auto-version + create tag/release |
| Deploy Stage | `deploy-stage.yml` | Tag push `v*-rc*` | Deploy to Stage (approval required) |
| Deploy Prod | `deploy-prod.yml` | Release published | Deploy to Prod (approval required) |
| Release Report | `release-report.yml` | Manual / daily 9 AM ET | Environment diff report |
| Notify | `notify-teams.yml` | After any deploy | Deployment notification (Teams or email) |

## Notification Setup

There are two notification paths. Use whichever is available (or both).

### Option A: Direct Teams Webhook (when security approves)

| Setting | Type | Key | Description |
|---------|------|-----|-------------|
| Teams Webhook | **Variable** | `TEAMS_WEBHOOK_URL` | Teams Incoming Webhook or Power Automate HTTP trigger URL |

> **Why a Variable and not a Secret?** GitHub Actions cannot test `secrets.*` in `if:` conditions — they always evaluate as empty. The webhook URL must be a Variable so the workflow can check if it's configured. The URL will be visible in workflow logs, but it's a POST-only endpoint.

### Option B: Email → Power Automate → Teams (workaround)

Use this when Teams webhooks are blocked by security.

| Setting | Type | Key | Description |
|---------|------|-----|-------------|
| Email Recipient | **Variable** | `NOTIFICATION_EMAIL` | Distribution list or shared mailbox for CI notifications |
| SMTP Server | **Secret** | `SMTP_SERVER` | e.g., `smtp.office365.com` |
| SMTP Port | **Secret** | `SMTP_PORT` | e.g., `587` |
| SMTP Username | **Secret** | `SMTP_USERNAME` | Sender email address |
| SMTP Password | **Secret** | `SMTP_PASSWORD` | Sender email password or app password |

**Setup steps:**
1. Configure `NOTIFICATION_EMAIL` variable and SMTP secrets in GitHub
2. In Outlook: create a rule — emails from the sender with subject containing `arrive-apis` → mark read → move to `CI-To-Teams` folder
3. In Power Automate: trigger on new email in `CI-To-Teams` → parse HTML body → post to Teams channel

## Direct Pushes to Develop

Commits pushed directly to `develop` (without a PR) deploy to Dev/Test normally and are included in version calculation at promotion time. If the commit message follows conventional format, it's categorized properly; otherwise it defaults to a patch bump.

## Rollback

Use the **Emergency Rollback** workflow:
1. **Actions → "CI/CD: Emergency Rollback"**
2. Select environment, service, target tag
3. Approve if stage/prod

### Hotfix Process

1. Branch from the RC tag: `git checkout -b fix/hotfix v1.2.0-rc1`
2. Make the fix, push
3. Trigger promote with the fix branch commit SHA
4. After Stage is validated, cherry-pick to develop
