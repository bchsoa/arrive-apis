# DocuSign Secret Swap Procedure

This document describes how to update DocuSign configuration in an environment by modifying AWS Secrets Manager, ConfigMaps, and restarting pods.

---

## When to Use This

- Swapping DocuSign config between environments (e.g., prod → demo for testing)
- Updating integration keys, user IDs, or private keys
- Troubleshooting DocuSign authentication failures

---

## Prerequisites

- AWS CLI configured with appropriate profiles (`dev-admin`, `test-admin`, `stage-admin`, `prod-admin`)
- kubectl access to the target EKS cluster
- jq installed for JSON parsing

---

## Procedure

### Step 1: Switch to Target Environment

```bash
# For PROD
export AWS_PROFILE=prod-admin
aws eks update-kubeconfig --name sscawse1pae-eks-1 --region us-east-1

# For STAGE
export AWS_PROFILE=stage-admin
aws eks update-kubeconfig --name sscawse1gae-eks-1 --region us-east-1

# For TEST
export AWS_PROFILE=test-admin
aws eks update-kubeconfig --name sscawse1tae-eks-1 --region us-east-1

# For DEV
export AWS_PROFILE=dev-admin
aws eks update-kubeconfig --name sscawse1VAE-eks-1 --region us-east-1
```

### Step 2: View Current Secret Values (Optional)

```bash
# View current secret (excludes privateKeyBase64 for readability)
aws secretsmanager get-secret-value --secret-id arrive/prod/docusign --query SecretString --output text | jq -r 'to_entries[] | select(.key != "privateKeyBase64") | "\(.key): \(.value)"' | sort
```

### Step 3: Update AWS Secrets Manager

To swap PROD to use STAGE/demo DocuSign configuration:

```bash
export AWS_PROFILE=prod-admin

# Get source (STAGE) DocuSign values
STAGE_SECRET=$(aws secretsmanager get-secret-value --secret-id arrive/stage/docusign --query SecretString --output text --profile stage-admin)
STAGE_INTEGRATION_KEY=$(echo $STAGE_SECRET | jq -r '.integrationKey')
STAGE_USER_ID=$(echo $STAGE_SECRET | jq -r '.userId')
STAGE_PRIVATE_KEY=$(echo $STAGE_SECRET | jq -r '.privateKeyBase64')
STAGE_BAA_TEMPLATE_ID=$(echo $STAGE_SECRET | jq -r '.baaTemplateId')
STAGE_WEBHOOK_SECRET=$(echo $STAGE_SECRET | jq -r '.webhookSecret')

# Get current PROD S3/AWS values (preserve these)
PROD_SECRET=$(aws secretsmanager get-secret-value --secret-id arrive/prod/docusign --query SecretString --output text)
PROD_AWS_KEY=$(echo $PROD_SECRET | jq -r '.AWS_ACCESS_KEY_ID')
PROD_AWS_SECRET=$(echo $PROD_SECRET | jq -r '.AWS_SECRET_ACCESS_KEY')
PROD_S3_BUCKET=$(echo $PROD_SECRET | jq -r '.AWS_S3_BUCKET')

# Update prod secret with STAGE DocuSign values while preserving PROD S3 credentials
aws secretsmanager update-secret --secret-id arrive/prod/docusign --secret-string "{
  \"integrationKey\": \"$STAGE_INTEGRATION_KEY\",
  \"userId\": \"$STAGE_USER_ID\",
  \"privateKeyBase64\": \"$STAGE_PRIVATE_KEY\",
  \"baaTemplateId\": \"$STAGE_BAA_TEMPLATE_ID\",
  \"webhookSecret\": \"$STAGE_WEBHOOK_SECRET\",
  \"AWS_ACCESS_KEY_ID\": \"$PROD_AWS_KEY\",
  \"AWS_S3_BUCKET\": \"$PROD_S3_BUCKET\",
  \"AWS_SECRET_ACCESS_KEY\": \"$PROD_AWS_SECRET\"
}"
```

### Step 4: Identify ConfigMap Names

```bash
kubectl get configmap -n arrive-apis
kubectl get configmap -n documents
```

Expected output:
- `arrive-api-config` in `arrive-apis` namespace
- `documents-config` in `documents` namespace

### Step 5: Patch ConfigMaps

Update the auth server and API host to point to demo DocuSign:

```bash
# Patch arrive-api ConfigMap
kubectl patch configmap arrive-api-config -n arrive-apis --type='json' -p='[
  {"op": "replace", "path": "/data/DOCUSIGN_AUTH_SERVER", "value": "https://account-d.docusign.com"},
  {"op": "replace", "path": "/data/DOCUSIGN_API_HOST", "value": "https://demo.docusign.net/restapi"}
]'

# Patch documents ConfigMap
kubectl patch configmap documents-config -n documents --type='json' -p='[
  {"op": "replace", "path": "/data/DOCUSIGN_AUTH_SERVER", "value": "https://account-d.docusign.com"},
  {"op": "replace", "path": "/data/DOCUSIGN_API_HOST", "value": "https://demo.docusign.net"}
]'
```

### Step 6: Trigger ExternalSecret Refresh

Force the ExternalSecrets Operator to sync the updated secrets:

```bash
kubectl annotate externalsecret -n arrive-apis --all force-sync=$(date +%s) --overwrite
kubectl annotate externalsecret -n documents --all force-sync=$(date +%s) --overwrite
```

### Step 7: Restart Deployments

```bash
kubectl rollout restart deployment/arrive-api -n arrive-apis
kubectl rollout restart deployment/documents -n documents
```

### Step 8: Wait for Rollout to Complete

```bash
kubectl rollout status deployment/arrive-api -n arrive-apis
kubectl rollout status deployment/documents -n documents
```

---

## Verification

### Check Environment Variables

```bash
kubectl exec deploy/arrive-api -n arrive-apis -- env | grep -E "^DOCUSIGN_" | sort
```

Expected output for demo DocuSign:
```
DOCUSIGN_API_HOST=https://demo.docusign.net/restapi
DOCUSIGN_API_VERSION=v2/
DOCUSIGN_AUTH_SERVER=https://account-d.docusign.com
DOCUSIGN_BAA_TEMPLATE_ID=<template-id>
DOCUSIGN_INTEGRATION_KEY=<integration-key>
DOCUSIGN_PRIVATE_KEY_BASE64=<base64-encoded-key>
DOCUSIGN_REDIRECT_URI=http://localhost:3000
DOCUSIGN_SCOPES=signature impersonation
DOCUSIGN_USER_ID=<user-id>
```

### Test JWT Authentication

```bash
kubectl exec deploy/arrive-api -n arrive-apis -- node -e "
const docusign = require('docusign-esign');
const apiClient = new docusign.ApiClient();
const authServer = process.env.DOCUSIGN_AUTH_SERVER;
apiClient.setOAuthBasePath(authServer.replace('https://', ''));
const integrationKey = process.env.DOCUSIGN_INTEGRATION_KEY;
const userId = process.env.DOCUSIGN_USER_ID;
const scopes = process.env.DOCUSIGN_SCOPES.split(' ');
const privateKey = Buffer.from(process.env.DOCUSIGN_PRIVATE_KEY_BASE64, 'base64');
console.log('Auth Server:', authServer);
console.log('Integration Key:', integrationKey);
console.log('User ID:', userId);
apiClient.requestJWTUserToken(integrationKey, userId, scopes, privateKey, 3600)
  .then(r => console.log('SUCCESS!'))
  .catch(e => console.log('FAILED:', e.message));
"

kubectl exec deploy/arrive-api -n arrive-apis -- node -e "
const docusign = require('docusign-esign');
const apiClient = new docusign.ApiClient();
apiClient.setOAuthBasePath('account.docusign.com');
const integrationKey = process.env.DOCUSIGN_INTEGRATION_KEY;
const userId = process.env.DOCUSIGN_USER_ID;
const scopes = ['signature', 'impersonation'];
const privateKey = Buffer.from(process.env.DOCUSIGN_PRIVATE_KEY_BASE64, 'base64');
apiClient.requestJWTUserToken(integrationKey, userId, scopes, privateKey, 3600)
  .then(r => console.log('SUCCESS'))
  .catch(e => {
    console.log('Error:', e.message);
    if (e.response) {
      console.log('Status:', e.response.status);
      console.log('Body:', JSON.stringify(e.response.body || e.response.data));
    }
  });
"
```

Expected output:
```
Auth Server: https://account-d.docusign.com
Integration Key: 75d418d2-d467-4093-a494-8ff59f6b5c72
User ID: eba77f77-bf33-41e9-b79a-97b82333a224
SUCCESS!
```

---

## Reverting to Production DocuSign

To restore PROD to use the actual production DocuSign (after fixing with Justin):

### Step 1: Update AWS Secrets Manager with Prod Values

```bash
export AWS_PROFILE=prod-admin

# Get current PROD S3/AWS values (preserve these)
PROD_SECRET=$(aws secretsmanager get-secret-value --secret-id arrive/prod/docusign --query SecretString --output text)
PROD_AWS_KEY=$(echo $PROD_SECRET | jq -r '.AWS_ACCESS_KEY_ID')
PROD_AWS_SECRET=$(echo $PROD_SECRET | jq -r '.AWS_SECRET_ACCESS_KEY')
PROD_S3_BUCKET=$(echo $PROD_SECRET | jq -r '.AWS_S3_BUCKET')
PROD_WEBHOOK_SECRET=$(echo $PROD_SECRET | jq -r '.webhookSecret')

# Set the PROD DocuSign values (get these from Justin / arrive_docusign folder)
PROD_INTEGRATION_KEY="eaf1bae1-661d-493c-bfb3-7c35bdea2bb3"
PROD_USER_ID="<GET_FROM_JUSTIN>"  # Must be the user ID from PRODUCTION DocuSign account
PROD_BAA_TEMPLATE_ID="a5330494-d5bf-46c6-a720-42b661b98894"

# Get the prod private key (base64 encoded) from local file or Justin
# Option 1: From local file
PROD_PRIVATE_KEY=$(cat /path/to/arrive_docusign/prod_private.key | base64)
# Option 2: Or set it directly if you have the base64 value

# Update the secret
aws secretsmanager update-secret --secret-id arrive/prod/docusign --secret-string "{
  \"integrationKey\": \"$PROD_INTEGRATION_KEY\",
  \"userId\": \"$PROD_USER_ID\",
  \"privateKeyBase64\": \"$PROD_PRIVATE_KEY\",
  \"baaTemplateId\": \"$PROD_BAA_TEMPLATE_ID\",
  \"webhookSecret\": \"$PROD_WEBHOOK_SECRET\",
  \"AWS_ACCESS_KEY_ID\": \"$PROD_AWS_KEY\",
  \"AWS_S3_BUCKET\": \"$PROD_S3_BUCKET\",
  \"AWS_SECRET_ACCESS_KEY\": \"$PROD_AWS_SECRET\"
}"
```

### Step 2: Patch ConfigMaps for Production

```bash
kubectl patch configmap arrive-api-config -n arrive-apis --type='json' -p='[
  {"op": "replace", "path": "/data/DOCUSIGN_AUTH_SERVER", "value": "https://account.docusign.com"},
  {"op": "replace", "path": "/data/DOCUSIGN_API_HOST", "value": "https://na4.docusign.net/restapi"}
]'

kubectl patch configmap documents-config -n documents --type='json' -p='[
  {"op": "replace", "path": "/data/DOCUSIGN_AUTH_SERVER", "value": "https://account.docusign.com"},
  {"op": "replace", "path": "/data/DOCUSIGN_API_HOST", "value": "https://na4.docusign.net"}
]'
```

### Step 3: Refresh and Restart

```bash
kubectl annotate externalsecret -n arrive-apis --all force-sync=$(date +%s) --overwrite
kubectl annotate externalsecret -n documents --all force-sync=$(date +%s) --overwrite
kubectl rollout restart deployment/arrive-api -n arrive-apis
kubectl rollout restart deployment/documents -n documents
```

---

## DocuSign Configuration Reference

### Demo vs Production

| Setting | Demo (dev/test/stage) | Production |
|---------|----------------------|------------|
| Auth Server | `https://account-d.docusign.com` | `https://account.docusign.com` |
| API Host | `https://demo.docusign.net/restapi` | `https://na4.docusign.net/restapi` |
| Admin Portal | `apps-d.docusign.com` | `apps.docusign.com` |

### Integration Keys

View integration keys from AWS Secrets Manager:

```bash
# Check all environments
for env in dev test stage prod; do
  profile="${env}-admin"
  echo "=== $env ==="
  aws secretsmanager get-secret-value --secret-id arrive/$env/docusign --query SecretString --output text --profile $profile 2>/dev/null | jq -r '.integrationKey' || echo "Error fetching"
done
```

Or check in DocuSign Admin Portal → Settings → Apps and Keys.

### User IDs

View user IDs from AWS Secrets Manager:

```bash
# Check all environments
for env in dev test stage prod; do
  profile="${env}-admin"
  echo "=== $env ==="
  aws secretsmanager get-secret-value --secret-id arrive/$env/docusign --query SecretString --output text --profile $profile 2>/dev/null | jq -r '.userId' || echo "Error fetching"
done
```

**Note:** The userId must match the DocuSign account type. A demo account userId won't work with production auth servers.

### BAA Template IDs

View BAA template IDs from AWS Secrets Manager:

```bash
# Check all environments
for env in dev test stage prod; do
  profile="${env}-admin"
  echo "=== $env ==="
  aws secretsmanager get-secret-value --secret-id arrive/$env/docusign --query SecretString --output text --profile $profile 2>/dev/null | jq -r '.baaTemplateId' || echo "Error fetching"
done
```

### Private Keys

#### Compare hashes across environments (AWS Secrets Manager)

```bash
# MD5 hash comparison - same hash = same key
for env in dev test stage prod; do
  profile="${env}-admin"
  echo "=== $env ==="
  aws secretsmanager get-secret-value --secret-id arrive/$env/docusign --query SecretString --output text --profile $profile 2>/dev/null | jq -r '.privateKeyBase64' | md5 || echo "Error fetching"
done
```

#### View decoded private key from AWS Secrets Manager

```bash
# Decode and view first/last lines of private key (to verify PEM format)
ENV=prod  # Change as needed: dev, test, stage, prod
PROFILE="${ENV}-admin"
aws secretsmanager get-secret-value --secret-id arrive/$ENV/docusign --query SecretString --output text --profile $PROFILE | jq -r '.privateKeyBase64' | base64 -d | head -5
echo "..."
aws secretsmanager get-secret-value --secret-id arrive/$ENV/docusign --query SecretString --output text --profile $PROFILE | jq -r '.privateKeyBase64' | base64 -d | tail -1
```

#### View decoded private key from running pods

```bash
# From arrive-api pod
kubectl exec deploy/arrive-api -n arrive-apis -- sh -c 'echo $DOCUSIGN_PRIVATE_KEY_BASE64 | base64 -d | head -5'
kubectl exec deploy/arrive-api -n arrive-apis -- sh -c 'echo $DOCUSIGN_PRIVATE_KEY_BASE64 | base64 -d | tail -1'

# From documents pod
kubectl exec deploy/documents -n documents -- sh -c 'echo $DOCUSIGN_PRIVATE_KEY_BASE64 | base64 -d | head -5'
kubectl exec deploy/documents -n documents -- sh -c 'echo $DOCUSIGN_PRIVATE_KEY_BASE64 | base64 -d | tail -1'
```

#### Compare private key hash between AWS Secrets Manager and pods

```bash
# Get hash from AWS Secrets Manager
ENV=prod
PROFILE="${ENV}-admin"
echo "=== AWS Secrets Manager ($ENV) ==="
aws secretsmanager get-secret-value --secret-id arrive/$ENV/docusign --query SecretString --output text --profile $PROFILE | jq -r '.privateKeyBase64' | md5

# Get hash from arrive-api pod
echo "=== arrive-api pod ==="
kubectl exec deploy/arrive-api -n arrive-apis -- sh -c 'echo $DOCUSIGN_PRIVATE_KEY_BASE64' | md5

# Get hash from documents pod
echo "=== documents pod ==="
kubectl exec deploy/documents -n documents -- sh -c 'echo $DOCUSIGN_PRIVATE_KEY_BASE64' | md5
```

---

## Troubleshooting

### 400 Bad Request on JWT Auth

**Cause:** User ID doesn't exist in the target DocuSign account (e.g., using demo userId with production auth server)

**Fix:** Ensure userId matches the DocuSign account type (demo vs production)

### consent_required Error

**Cause:** The impersonated user hasn't granted consent to the application

**Fix:** Have the user visit the consent URL:
```
https://{auth_server}/oauth/auth?response_type=code&scope=signature%20impersonation&client_id={integration_key}&redirect_uri=http://localhost:3000
```

### invalid_grant Error

**Cause:** Private key doesn't match the RSA keypair configured for the integration key

**Fix:** Verify the private key matches the one in DocuSign Admin → Apps and Keys → Your App → RSA Keypairs

---

## History

| Date | Change | By |
|------|--------|-----|
| Jan 25, 2026 | Swapped PROD to use demo DocuSign temporarily | Evgeny |

