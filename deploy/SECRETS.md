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
| `COGNITO_CLIENT_ID` | `arrive/{env}/cognito` | `clientId` | Cognito App Client ID |
| `DOCUSIGN_INTEGRATION_KEY` | `arrive/{env}/docusign` | `integrationKey` | DocuSign Integration Key |
| `DOCUSIGN_USER_ID` | `arrive/{env}/docusign` | `userId` | DocuSign User ID |
| `DOCUSIGN_PRIVATE_KEY_BASE64` | `arrive/{env}/docusign` | `privateKeyBase64` | DocuSign Private Key (base64) |
| `DOCUSIGN_BAA_TEMPLATE_ID` | `arrive/{env}/docusign` | `baaTemplateId` | DocuSign BAA Template ID |

**Non-secret configuration (set in values.yaml configMapValues section):**
- `COGNITO_REGION` - AWS region for Cognito
- `DOCUSIGN_AUTH_SERVER` - DocuSign auth server URL
- `DOCUSIGN_API_HOST` - DocuSign API host URL
- `DOCUSIGN_API_VERSION` - DocuSign API version
- `DOCUSIGN_REDIRECT_URI` - OAuth redirect URI
- `DOCUSIGN_SCOPES` - OAuth scopes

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
  "userId": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
  "privateKeyBase64": "base64-encoded-private-key",
  "baaTemplateId": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
}
```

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
| Dev | dev | TBD | `arrive/dev/` |
| UAT | uat | TBD | `arrive/uat/` |
| Staging | staging | TBD | `arrive/staging/` |
| Production | prod | TBD | `arrive/prod/` |

## How It Works

### Configuration Management
All non-secret configuration is stored in **ConfigMaps** (visible in Rancher UI):
- Service URLs, ports, database schemas
- Environment metadata (sandbox/dev/prod, ephemeral flag)
- Non-sensitive DocuSign/Cognito settings

### Secret Management
Sensitive data is stored in AWS Secrets Manager and synced via External Secrets Operator:
- Database credentials (host, user, password)
- API keys (SendGrid, Twilio, DocuSign)
- Cognito credentials

### For PR Builds (Ephemeral)
1. **Database services** (auth, brokerage, consumer): Use ephemeral PostgreSQL pod with credentials in ConfigMap
2. **Non-database services** (arrive-api, messaging): Use External Secrets for Cognito, DocuSign, SendGrid, Twilio
3. This allows real integration testing without exposing production DB
4. ConfigMap shows: `EPHEMERAL=true`, for DB services includes `DATABASE_HOST=postgres.<namespace>.svc.cluster.local`

### For Sandbox/Dev/UAT/Prod
1. All services use **External Secrets** from AWS Secrets Manager
2. Workflow sets `--set externalSecrets.enabled=true`
3. ESO pulls secrets and creates K8s Secrets
4. **Database services:** ConfigMap has only `DATABASE_SCHEMA` and `DATABASE_SSL`; Secret has all DB credentials (RDS)
5. **Non-database services:** ConfigMap has service URLs and non-secret config; Secret has API credentials
6. Pods read both ConfigMap (non-secret) and Secrets (sensitive) as environment variables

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

