# Tag-Based Release Strategy for arrive-apis

## Overview

This document describes the tag-based release strategy for promoting code through environments with approval gates, smoke tests, and emergency rollback capabilities.

## Flow Diagram

```
Developer → develop → Dev (auto) → Test (auto, sequential) → [QA validates]
                         |              |
                    smoke test     smoke test
                                                                    |
                                        Tag RC (v1.2.0-rc1) → Stage → [hsoa/quality-engineering approves]
                                                                    |
                                                              smoke test
                                                                    |
                                    Create Release (v1.2.0) → Prod → [hsoa/quality-engineering approves]
                                                                    |
                                                              smoke test
```

## Triggers

| Environment | Trigger | Approval Required | Smoke Test |
|-------------|---------|-------------------|------------|
| Dev | Push to `develop` | None (auto) | Yes |
| Test | After Dev succeeds (`workflow_run`) | None (auto) | Yes |
| Stage | Tag push `v*-rc*` | quality-engineering team | Yes |
| Prod | GitHub Release published | quality-engineering team | Yes |

## GitHub Environment Setup (One-Time)

### Step 1: Navigate to Environment Settings

1. Go to: https://github.com/HomeServicesOfAmerica/arrive-apis/settings/environments
2. You should see existing environments: `dev`, `test`, `stage`, `prod`

### Step 2: Configure Stage Environment

1. Click on `stage` environment
2. Check **"Required reviewers"**
3. Add reviewers (any one can approve):
   - `HomeServicesOfAmeria/quality-engineering`
4. Click **"Save protection rules"**

### Step 3: Configure Prod Environment

1. Click on `prod` environment
2. Check **"Required reviewers"**
3. Add reviewer: `QA Team`
4. Optionally enable **"Wait timer"**: 10 minutes (gives time to abort)
5. Click **"Save protection rules"**

## How to Use

### Promoting to Stage

When QA validates Test and says "ready for Stage":

```bash
# Find the validated commit SHA (from Test deployment or git log)
git log develop --oneline -5

# Create release candidate tag
git tag -a v1.2.0-rc1 <commit-sha> -m "Release candidate v1.2.0-rc1

Changes: https://github.com/HomeServicesOfAmerica/arrive-apis/compare/v1.1.0...v1.2.0-rc1

Includes:
- BLD-123: Feature description
- BLD-124: Bug fix description"

# Push the tag
git push origin v1.2.0-rc1
```

**What happens:**
1. Workflow triggers automatically
2. Workflow pauses at deploy step
3. Quality Engineering team receives email notification
4. Approver clicks "Review pending deployments" in GitHub
5. Approver clicks "Approve and deploy"
6. Stage deploys
7. **Smoke test runs automatically** - validates `/health` endpoint

### Promoting to Production

When QA validates Stage:

1. Go to: https://github.com/HomeServicesOfAmerica/arrive-apis/releases/new
2. **Choose a tag**: Type `v1.2.0` (new tag)
3. **Target**: Select `v1.2.0-rc1` (the validated RC tag)
4. **Release title**: `v1.2.0 - January 2026 Release`
5. **Description**: Add release notes (what changed)
6. Click **"Publish release"**

**What happens:**
1. Workflow triggers automatically
2. Workflow pauses at deploy step
3. Quality Engineering team receives email notification
4. Approver clicks "Approve and deploy"
5. Production deploys
6. **Smoke test runs automatically** - validates `/health` endpoint

## Emergency Rollback

If a deployment has issues:

### Using the Rollback Workflow

1. Go to: **Actions → "CI/CD: Emergency Rollback"**
2. Click **"Run workflow"**
3. Select:
   - **Environment**: dev/test/stage/prod
   - **Service**: which microservice to rollback
   - **Target tag**: the known-good image tag (e.g., `v1.1.0`)
   - **Reason**: why you're rolling back
4. Click **"Run workflow"**
5. For stage/prod: approve when prompted
6. Smoke test runs automatically after rollback

### Finding Previous Tags

```bash
# List recent tags
git tag -l 'v*' --sort=-version:refname | head -10

# Or check ECR for available images
aws ecr describe-images --repository-name appservice-arrive \
  --query 'imageDetails[*].imageTags' --output table
```

## Tag Naming Convention

| Tag Pattern | Environment | Example |
|-------------|-------------|---------|
| `v*-rc*` | Stage | `v1.2.0-rc1`, `v1.2.0-rc2` |
| `v*` (no -rc) | Prod (via Release) | `v1.2.0`, `v1.2.1` |

## Smoke Tests

All deployments include automatic smoke tests that:

1. Wait 30 seconds for services to stabilize
2. Check the `/health` endpoint with retries (up to 10 attempts)
3. Verify each microservice status (auth, brokerage, messaging, documents)
4. Display deployed version in the workflow summary

The smoke test action is located at `.github/actions/smoke-test/action.yml` and can be customized with parameters:
- `api-url`: Target API URL
- `environment`: Environment name for reporting
- `max-retries`: Number of retry attempts (default: 10)
- `retry-interval`: Seconds between retries (default: 15)
- `stabilization-wait`: Initial wait time (default: 30)

## FAQ

### Does tagging block developers?

**No.** Tags point to specific commits, not branch HEAD. Developers can keep merging to `develop` - it doesn't affect the tagged commit.

### What if I need to fix a bug in Stage?

1. Branch from the RC tag: `git checkout -b fix/stage-bug v1.2.0-rc1`
2. Make the fix, commit
3. Create new RC: `git tag -a v1.2.0-rc2`
4. Push: `git push origin fix/stage-bug v1.2.0-rc2`
5. After Stage validated, cherry-pick fix to develop

### How do reviewers see the diff?

- Click the commit link in the approval screen
- Or use the compare URL in the tag message:
  `https://github.com/HomeServicesOfAmerica/arrive-apis/compare/v1.1.0...v1.2.0-rc1`

### Can I still use manual workflow_dispatch?

Yes, manual triggers still work as backup. The tag-based flow is recommended for standard releases.

### What if smoke test fails?

1. The workflow will report failure
2. Investigate the health endpoint issues
3. Either fix and re-deploy, or use the **Rollback workflow** to restore previous version

## Related Files

| File | Description |
|------|-------------|
| `.github/workflows/deploy-dev.yml` | Dev deployment (push to develop) |
| `.github/workflows/deploy-test.yml` | Test deployment (after Dev succeeds) |
| `.github/workflows/deploy-stage.yml` | Stage deployment (tag push v*-rc*) |
| `.github/workflows/deploy-prod.yml` | Production deployment (GitHub Release) |
| `.github/workflows/rollback.yml` | Emergency rollback workflow |
| `.github/actions/smoke-test/action.yml` | Reusable smoke test action |
