# Secrets Management

This document explains how secrets are managed across environments for the Arrive platform.

## Architecture Overview

```
┌────────────────────────────────────────────────────────────────────────────┐
│                          AWS Secrets Manager                               │
│  ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐               │
│  │ arrive/sandbox/ │ │ arrive/dev/     │ │ arrive/prod/    │   ...         │
│  │ ├── cognito     │ │ ├── cognito     │ │ ├── cognito     │               │
│  │ ├── rds         │ │ ├── rds         │ │ ├── rds         │               │
│  │ ├── docusign    │ │ ├── docusign    │ │ ├── docusign    │               │
│  │ ├── sendgrid    │ │ ├── sendgrid    │ │ ├── sendgrid    │               │
│  │ └── twilio      │ │ └── twilio      │ │ └── twilio      │               │
│  └─────────────────┘ └─────────────────┘ └─────────────────┘               │
└────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────────┐
│                    External Secrets Operator (ESO)                         │
│         (Installed in EKS cluster, syncs secrets to K8s Secrets)           │
└────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         Kubernetes Secrets                                  │
│  (Created by ESO, mounted as environment variables in pods)                 │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                              Application                                    │
│                    (Reads secrets via process.env.*)                        │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Secrets by Service

### hsoa-appservice-arrive

| Environment Variable | AWS Secret Path | Property | Description |
|---------------------|-----------------|----------|-------------|
| `COGNITO_USER_POOL_ID` | `arrive/{env}/cognito` | `userPoolId` | Cognito User Pool ID |
| `COGNITO_APP_CLIENT_ID` | `arrive/{env}/cognito` | `clientId` | Cognito App Client ID |
| `DOCUSIGN_INTEGRATION_KEY` | `arrive/{env}/docusign` | `integrationKey` | DocuSign Integration Key |
| `DOCUSIGN_PRIVATE_KEY_BASE64` | `arrive/{env}/docusign` | `privateKeyBase64` | DocuSign Private Key (base64) |
| `ESIGN_WEBHOOK_SECRET` | `arrive/{env}/docusign` | `webhookSecret` | DocuSign webhook HMAC secret |
| `LOKI_HOST` | `arrive/{env}/loki-push` | `host` | Loki push gateway host |
| `LOKI_PASSWORD` | `arrive/{env}/loki-push` | `password` | Loki push gateway password |
| `PHM_LAMBDA_API_KEY` | `arrive/{env}/phm` | `phmLambdaApiKey` | PHM Lambda API key |

**Non-secret configuration (ConfigMap — from values.yaml defaults or workflow `--set` overrides):**
- `COGNITO_REGION` - AWS region for Cognito
- `DOCUSIGN_AUTH_SERVER` - DocuSign auth server URL (values.yaml default: demo; prod workflow overrides to production)
- `DOCUSIGN_API_HOST` - DocuSign API host URL (same pattern)
- `DOCUSIGN_API_VERSION` - DocuSign API version
- `DOCUSIGN_REDIRECT_URI` - OAuth redirect URI
- `DOCUSIGN_SCOPES` - OAuth scopes
- `DOCUSIGN_USER_ID` - DocuSign User ID (**from GitHub Environment variable** `${{ vars.DOCUSIGN_USER_ID }}`)
- `DOCUSIGN_BAA_TEMPLATE_ID` - BAA Template ID (**from GitHub Environment variable** `${{ vars.DOCUSIGN_BAA_TEMPLATE_ID }}`)
- `DOCUSIGN_NUM_COBUYERS_ALLOWED` - Max co-buyers allowed
- Service URLs (`AUTH_SERVICE_URL`, `BROKERAGE_SERVICE_URL`, etc.)
- `BUYER_APP_URL`, `AGENT_APP_URL`, `PHM_LAMBDA_URL`

### hsoa-microservice-documents

| Environment Variable | AWS Secret Path | Property | Description |
|---------------------|-----------------|----------|-------------|
| `DATABASE_HOST` | `arrive/{env}/rds` | `host` | RDS host |
| `DATABASE_PORT` | `arrive/{env}/rds` | `port` | RDS port |
| `DATABASE_NAME` | `arrive/{env}/rds` | `dbname` | Database name |
| `DATABASE_USER` | `arrive/{env}/rds` | `username` | Database username |
| `DATABASE_PASSWORD` | `arrive/{env}/rds` | `password` | Database password |
| `DOCUSIGN_INTEGRATION_KEY` | `arrive/{env}/docusign` | `integrationKey` | DocuSign Integration Key |
| `DOCUSIGN_PRIVATE_KEY_BASE64` | `arrive/{env}/docusign` | `privateKeyBase64` | DocuSign Private Key (base64) |
| `AWS_S3_BUCKET` | `arrive/{env}/docusign` | `AWS_S3_BUCKET` | S3 bucket for document storage |
| `AWS_ACCESS_KEY_ID` | `arrive/{env}/docusign` | `AWS_ACCESS_KEY_ID` | S3 access key |
| `AWS_SECRET_ACCESS_KEY` | `arrive/{env}/docusign` | `AWS_SECRET_ACCESS_KEY` | S3 secret key |
| `STORAGE_SIGNING_SECRET` | `arrive/{env}/docusign` | `STORAGE_SIGNING_SECRET` | JWT signing secret for secure document URLs |
| `LOKI_HOST` | `arrive/{env}/loki-push` | `host` | Loki push gateway host |
| `LOKI_PASSWORD` | `arrive/{env}/loki-push` | `password` | Loki push gateway password |

**Non-secret configuration (ConfigMap — from values.yaml defaults or workflow `--set` overrides):**
- `DATABASE_SCHEMA` - PostgreSQL schema (`documents`)
- `DATABASE_SSL` - SSL mode (true for RDS, false for ephemeral)
- `DOCUSIGN_AUTH_SERVER` - DocuSign auth server URL
- `DOCUSIGN_API_HOST` - DocuSign API host URL
- `DOCUSIGN_USER_ID` - DocuSign User ID (**from GitHub Environment variable**)
- `DOCUSIGN_BAA_TEMPLATE_ID` - BAA Template ID (**from GitHub Environment variable**)
- `STORAGE_PROVIDER` - Storage backend (`s3`)
- `AWS_REGION` - AWS region for S3
- Service URLs, `AGENT_APP_URL`, `BUYER_APP_URL`

### hsoa-appservice-auth, hsoa-microservice-brokerage, hsoa-microservice-consumer

| Environment Variable | AWS Secret Path | Property | Description |
|---------------------|-----------------|----------|-------------|
| `DATABASE_HOST` | `arrive/{env}/rds` | `host` | RDS host |
| `DATABASE_PORT` | `arrive/{env}/rds` | `port` | RDS port |
| `DATABASE_NAME` | `arrive/{env}/rds` | `dbname` | Database name |
| `DATABASE_USER` | `arrive/{env}/rds` | `username` | Database username |
| `DATABASE_PASSWORD` | `arrive/{env}/rds` | `password` | Database password |

**Non-secret configuration (set in values.yaml configMapValues section):**
- `DATABASE_SCHEMA` - PostgreSQL schema (auth/brokerage/consumer)
- `DATABASE_SSL` - SSL mode (true for RDS, false for ephemeral postgres)
- **Note:** For Sandbox/Prod, DB credentials are ONLY in Secret. For PR builds, DB credentials are set via `--set` and appear in ConfigMap.

### hsoa-microservice-messaging

| Environment Variable | AWS Secret Path | Property | Description |
|---------------------|-----------------|----------|-------------|
| `SENDGRID_API_KEY` | `arrive/{env}/sendgrid` | `apiKey` | SendGrid API key |
| `SENDGRID_SENDER_EMAIL` | `arrive/{env}/sendgrid` | `senderEmail` | From email address |
| `SENDGRID_SENDER_FIRSTNAME` | `arrive/{env}/sendgrid` | `senderFirstName` | From first name |
| `SENDGRID_SENDER_LASTNAME` | `arrive/{env}/sendgrid` | `senderLastName` | From last name |
| `TWILIO_ACCOUNT_SID` | `arrive/{env}/twilio` | `accountSid` | Twilio Account SID |
| `TWILIO_AUTH_TOKEN` | `arrive/{env}/twilio` | `authToken` | Twilio Auth Token |
| `TWILIO_SMS_FROM` | `arrive/{env}/twilio` | `phoneNumber` | Twilio phone number |

## AWS Secrets Manager Structure

### arrive/sandbox/cognito
```json
{
  "userPoolId": "us-east-1_xxxxxxxxx",
  "clientId": "xxxxxxxxxxxxxxxxxxxxxxxxxx"
}
```

### arrive/sandbox/rds
```json
{
  "host": "your-rds-endpoint.rds.amazonaws.com",
  "port": "5432",
  "dbname": "arrivedb",
  "username": "dbadmin",
  "password": "your-password"
}
```

### arrive/sandbox/docusign
```json
{
  "integrationKey": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
  "privateKeyBase64": "base64-encoded-private-key",
  "webhookSecret": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
  "AWS_S3_BUCKET": "your-s3-bucket-name",
  "AWS_ACCESS_KEY_ID": "AKIAxxxxxxxxxxxxxxxxxx",
  "AWS_SECRET_ACCESS_KEY": "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
  "STORAGE_SIGNING_SECRET": "your-signing-secret"
}
```

> **Note:** `userId` and `baaTemplateId` were moved out of this secret into ConfigMaps
> (populated from GitHub Environment variables). See [DOCUSIGN_CONFIG_GUIDE.md](DOCUSIGN_CONFIG_GUIDE.md).

### arrive/sandbox/sendgrid
```json
{
  "apiKey": "SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
  "senderEmail": "no-reply@arrivehome.net",
  "senderFirstName": "Arrive",
  "senderLastName": "App"
}
```

### arrive/sandbox/twilio
```json
{
  "accountSid": "ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
  "authToken": "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
  "phoneNumber": "+1xxxxxxxxxx"
}
```

## Quick Reference: ConfigMap vs Secret

### Database Services (auth, brokerage, consumer)

| Environment | ConfigMap | Secret | `externalSecrets.enabled` |
|-------------|-----------|--------|--------------------------|
| **PR Build** | `ENV`, `EPHEMERAL=true`, `DATABASE_SCHEMA`, `DATABASE_SSL=false`, **all DB credentials** | None | `false` |
| **Sandbox** | `ENV`, `EPHEMERAL=false`, `DATABASE_SCHEMA`, `DATABASE_SSL=true` | **All DB credentials** from AWS | `true` |

**Key:** If DB credentials in ConfigMap → ephemeral postgres. If NOT in ConfigMap → RDS from Secret.

### Non-Database Services (arrive-api, messaging)

| Environment | ConfigMap | Secret | `externalSecrets.enabled` |
|-------------|-----------|--------|--------------------------|
| **PR Build** | `ENV`, `EPHEMERAL=true`, service URLs, non-secret config | API credentials from AWS | `true` |
| **Sandbox** | `ENV`, `EPHEMERAL=false`, service URLs, non-secret config | API credentials from AWS | `true` |

**Key:** Both use External Secrets for API credentials (enables real Cognito/SendGrid/Twilio testing).

## Environments

| Environment | AWS Account | EKS Cluster | Secrets Path Prefix |
|------------|-------------|-------------|---------------------|
| PR Builds (ephemeral) | sandbox | sscawse1bae-eks-1 | `arrive/sandbox/` |
| Sandbox | sandbox | sscawse1bae-eks-1 | `arrive/sandbox/` |
| Dev | dev | sscawse1VAE-eks-1 | `arrive/dev/` |
| Test | test | sscawse1tae-eks-1 | `arrive/test/` |
| Staging | staging | sscawse1gae-eks-1 | `arrive/stage/` |
| Production | prod | sscawse1pae-eks-1 | `arrive/prod/` |

## How It Works

### Configuration Management
All non-secret configuration is stored in **ConfigMaps** (visible in Rancher UI):
- Service URLs, ports, database schemas
- Environment metadata (sandbox/dev/prod, ephemeral flag)
- Non-sensitive DocuSign settings (`AUTH_SERVER`, `API_HOST`, `USER_ID`, `BAA_TEMPLATE_ID`)
- Non-sensitive Cognito settings (`COGNITO_REGION`)

**Source of truth for ConfigMap values:**
- **values.yaml defaults** — base values (demo DocuSign URLs, service ports, etc.)
- **Workflow `--set` overrides** — environment-specific values that differ from defaults
- **GitHub Environment variables** — `DOCUSIGN_USER_ID` and `DOCUSIGN_BAA_TEMPLATE_ID` are sourced from GitHub Environment settings (repo → Settings → Environments → `<env>`). This pattern will expand to cover more configMapValues over time.

> **Future direction:** Move all workflow-hardcoded configMapValues (service URLs, app URLs, etc.) into GitHub Environment variables so environment-specific config is managed in one place.

### Secret Management
Sensitive data is stored in AWS Secrets Manager and synced via External Secrets Operator:
- Database credentials (host, user, password)
- API keys (SendGrid, Twilio)
- DocuSign secrets (integration key, private key, webhook secret, S3 credentials)
- Cognito credentials (pool ID, client ID)

### For PR Builds (Ephemeral)
1. **Database services** (auth, brokerage, consumer): Use ephemeral PostgreSQL pod with credentials in ConfigMap
2. **Non-database services** (arrive-api, messaging): Use External Secrets for Cognito, DocuSign, SendGrid, Twilio
3. This allows real integration testing without exposing production DB
4. ConfigMap shows: `EPHEMERAL=true`, for DB services includes `DATABASE_HOST=postgres.<namespace>.svc.cluster.local`

### For Sandbox/Dev/Test/Stage/Prod
1. All services use **External Secrets** from AWS Secrets Manager
2. Workflow sets `--set externalSecrets.enabled=true`
3. ESO pulls secrets and creates K8s Secrets
4. **Database services:** ConfigMap has only `DATABASE_SCHEMA` and `DATABASE_SSL`; Secret has all DB credentials (RDS)
5. **Non-database services:** ConfigMap has service URLs, DocuSign non-secrets (USER_ID, BAA_TEMPLATE_ID, AUTH_SERVER, API_HOST), and other non-secret config; Secret has API credentials (integration key, private key, etc.)
6. Pods read both ConfigMap (non-secret) and Secrets (sensitive) as environment variables
7. `DOCUSIGN_USER_ID` and `DOCUSIGN_BAA_TEMPLATE_ID` come from **GitHub Environment variables** via workflow `--set configMapValues.DOCUSIGN_USER_ID="${{ vars.DOCUSIGN_USER_ID }}"`

## Adding a New Secret

1. **Add to AWS Secrets Manager:**
   ```bash
   aws secretsmanager update-secret \
     --secret-id arrive/sandbox/your-service \
     --secret-string '{"newKey":"newValue"}'
   ```

2. **Update values.yaml:**
   ```yaml
   externalSecrets:
     secrets:
       NEW_ENV_VAR:
         key: arrive/sandbox/your-service
         property: newKey
   ```

3. **Use in code:**
   ```typescript
   const value = process.env.NEW_ENV_VAR;
   ```

## Adding a New Environment (e.g., dev)

1. **Create secrets in AWS Secrets Manager:**
   - `arrive/dev/cognito`
   - `arrive/dev/rds`
   - `arrive/dev/docusign`
   - `arrive/dev/sendgrid`
   - `arrive/dev/twilio`

2. **Create new workflow** (`deploy-dev.yml`):
   - Copy from `deploy-sandbox.yml`
   - Update `EKS_CLUSTER_NAME` to dev cluster
   - Update AWS role ARN to dev account

3. **Update Helm values dynamically:**
   ```bash
   helm upgrade --install hsoa-appservice-arrive hsoa-appservice-arrive \
     --set externalSecrets.enabled=true \
     --set externalSecrets.secrets.COGNITO_USER_POOL_ID.key="arrive/dev/cognito" \
     # ... etc
   ```

   Or create environment-specific values files:
   - `values-sandbox.yaml`
   - `values-dev.yaml`
   - `values-prod.yaml`

## Viewing Configuration in Rancher

### ConfigMaps (Non-Secret Configuration)
In Rancher UI → Namespace → ConfigMaps, you'll see:
- `<service-name>-config` - Contains all non-secret environment variables
- Example for `auth-config`: `PORT=3001`, `DATABASE_SCHEMA=auth`, `DATABASE_SSL=true`, `ENV=sandbox`, `EPHEMERAL=false`

### Secrets (Sensitive Data)
In Rancher UI → Namespace → Secrets, you'll see:
- `<service-name>-secrets` - Contains sensitive data from AWS Secrets Manager
- Example for `auth-secrets`: `DATABASE_HOST`, `DATABASE_USER`, `DATABASE_PASSWORD`

## Troubleshooting

### Check if ExternalSecret is synced
```bash
kubectl get externalsecret -n <namespace>
# Status should show "SecretSynced"
```

### View ConfigMap contents
```bash
kubectl get configmap <service-name>-config -n <namespace> -o yaml
# Example: kubectl get configmap auth-config -n authservice -o yaml
```

### View secret contents
```bash
kubectl get secret <secret-name> -n <namespace> -o jsonpath='{.data}' | jq -r 'to_entries[] | "\(.key): \(.value | @base64d)"'
```

### Check pod environment variables
```bash
kubectl exec -it <pod-name> -n <namespace> -- env | grep -E "(COGNITO|DOCUSIGN|SENDGRID|TWILIO|DATABASE)"
```

### Force secret refresh
```bash
kubectl annotate externalsecret <name> -n <namespace> force-sync=$(date +%s)
```

## Why ConfigMaps?

**Before:** All env vars were hardcoded in Deployment spec, hard to debug

**Now:** Non-secret config in ConfigMaps → visible in Rancher UI, easy to inspect per-environment settings

**Benefits:**
- View configuration without `kubectl describe deployment`
- See which schema each service uses
- See if SSL is enabled for database
- See service discovery URLs
- Track environment differences (sandbox vs dev vs prod)
- Audit configuration changes via Rancher UI
- Promote/swap DocuSign config (USER_ID, BAA_TEMPLATE_ID) via Rancher kubectl shell without AWS access

## GitHub Environment Variables

Some ConfigMap values are **sourced from GitHub Environment variables** rather than hardcoded in workflows. This allows updating config without code changes.

| GitHub Variable | Used In | Workflow Reference | Scope |
|---|---|---|---|
| `DOCUSIGN_USER_ID` | arrive-api, documents | `${{ vars.DOCUSIGN_USER_ID }}` | Environment (dev, test, stage, prod, sandbox) |
| `DOCUSIGN_BAA_TEMPLATE_ID` | arrive-api, documents | `${{ vars.DOCUSIGN_BAA_TEMPLATE_ID }}` | Environment |
| `SANDBOX_DOCUSIGN_USER_ID` | arrive-api, documents | `${{ vars.SANDBOX_DOCUSIGN_USER_ID }}` | Repo-level (PR branches only) |
| `SANDBOX_DOCUSIGN_BAA_TEMPLATE_ID` | arrive-api, documents | `${{ vars.SANDBOX_DOCUSIGN_BAA_TEMPLATE_ID }}` | Repo-level (PR branches only) |

**To update:** Repo → Settings → Environments → select environment → Variables

> **Future:** More configMapValues (service URLs, app URLs, PHM_LAMBDA_URL, etc.) will be migrated to GitHub Environment variables to centralize environment-specific config management.

## See Also

- [DOCUSIGN_CONFIG_GUIDE.md](DOCUSIGN_CONFIG_GUIDE.md) — DocuSign configuration inspection, updates, and testing
- [DOCUSIGN_SECRET_SWAP_PROCEDURE.md](DOCUSIGN_SECRET_SWAP_PROCEDURE.md) — DocuSign secret rotation (integration key, private key)
