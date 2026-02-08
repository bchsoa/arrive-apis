# DocuSign Secret Swap Procedure

This document describes how to update DocuSign configuration in an environment by modifying AWS Secrets Manager, ConfigMaps, and restarting pods.

> **Architecture Note (as of this refactor):** Only truly sensitive values (`integrationKey`, `privateKeyBase64`, `webhookSecret`) remain in AWS Secrets Manager. Non-secret config (`userId`, `baaTemplateId`, `AUTH_SERVER`, `API_HOST`, etc.) are managed via Kubernetes ConfigMaps so developers can promote/swap them via Rancher UI (Storage → ConfigMaps → Edit) or Rancher kubectl shell **without AWS access**. In Rancher kubectl shell, `k` is the default alias for `kubectl`.

> **Shared Configs:** Sandbox, dev, test, and stage all share the same dev DocuSign integration key, private key, user ID, and BAA template ID. Only **prod** uses separate production DocuSign credentials. (This can be separated later if needed.)

---

## When to Use This

- Swapping DocuSign config between environments (e.g., prod → demo for testing)
- Updating integration keys or private keys (AWS Secrets Manager)
- Updating user IDs or BAA template IDs (ConfigMap only — no AWS access needed; see [DOCUSIGN_CONFIG_GUIDE.md](DOCUSIGN_CONFIG_GUIDE.md))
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

# Get source (STAGE) DocuSign SECRET values only
STAGE_SECRET=$(aws secretsmanager get-secret-value --secret-id arrive/stage/docusign --query SecretString --output text --profile stage-admin)
STAGE_INTEGRATION_KEY=$(echo $STAGE_SECRET | jq -r '.integrationKey')
STAGE_PRIVATE_KEY=$(echo $STAGE_SECRET | jq -r '.privateKeyBase64')
STAGE_WEBHOOK_SECRET=$(echo $STAGE_SECRET | jq -r '.webhookSecret')

# Get current PROD S3/AWS values (preserve these)
PROD_SECRET=$(aws secretsmanager get-secret-value --secret-id arrive/prod/docusign --query SecretString --output text)
PROD_AWS_KEY=$(echo $PROD_SECRET | jq -r '.AWS_ACCESS_KEY_ID')
PROD_AWS_SECRET=$(echo $PROD_SECRET | jq -r '.AWS_SECRET_ACCESS_KEY')
PROD_S3_BUCKET=$(echo $PROD_SECRET | jq -r '.AWS_S3_BUCKET')
PROD_STORAGE_SIGNING=$(echo $PROD_SECRET | jq -r '.STORAGE_SIGNING_SECRET')

# Update prod secret with STAGE DocuSign values while preserving PROD S3 credentials
# NOTE: userId and baaTemplateId are NO LONGER in secrets — update them via ConfigMap (Step 5)
aws secretsmanager update-secret --secret-id arrive/prod/docusign --secret-string "{
  \"integrationKey\": \"$STAGE_INTEGRATION_KEY\",
  \"privateKeyBase64\": \"$STAGE_PRIVATE_KEY\",
  \"webhookSecret\": \"$STAGE_WEBHOOK_SECRET\",
  \"AWS_ACCESS_KEY_ID\": \"$PROD_AWS_KEY\",
  \"AWS_S3_BUCKET\": \"$PROD_S3_BUCKET\",
  \"AWS_SECRET_ACCESS_KEY\": \"$PROD_AWS_SECRET\",
  \"STORAGE_SIGNING_SECRET\": \"$PROD_STORAGE_SIGNING\"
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

Update the auth server, API host, user ID, and BAA template ID via ConfigMap:

```bash
# Patch arrive-api ConfigMap (all DocuSign non-secret config)
kubectl patch configmap arrive-api-config -n arrive-apis --type='json' -p='[
  {"op": "replace", "path": "/data/DOCUSIGN_AUTH_SERVER", "value": "https://account-d.docusign.com"},
  {"op": "replace", "path": "/data/DOCUSIGN_API_HOST", "value": "https://demo.docusign.net/restapi"},
  {"op": "replace", "path": "/data/DOCUSIGN_USER_ID", "value": "<STAGE_USER_ID>"},
  {"op": "replace", "path": "/data/DOCUSIGN_BAA_TEMPLATE_ID", "value": "<STAGE_BAA_TEMPLATE_ID>"}
]'

# Patch documents ConfigMap
kubectl patch configmap documents-config -n documents --type='json' -p='[
  {"op": "replace", "path": "/data/DOCUSIGN_AUTH_SERVER", "value": "https://account-d.docusign.com"},
  {"op": "replace", "path": "/data/DOCUSIGN_API_HOST", "value": "https://demo.docusign.net"},
  {"op": "replace", "path": "/data/DOCUSIGN_USER_ID", "value": "<STAGE_USER_ID>"},
  {"op": "replace", "path": "/data/DOCUSIGN_BAA_TEMPLATE_ID", "value": "<STAGE_BAA_TEMPLATE_ID>"}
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

After completing the swap, verify using the commands in [DOCUSIGN_CONFIG_GUIDE.md](DOCUSIGN_CONFIG_GUIDE.md):

- **Section 2** — Inspect DocuSign config from pods
- **Section 6** — Test JWT authentication from both arrive-api and documents pods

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

# Set the PROD DocuSign SECRET values only (get these from Justin / arrive_docusign folder)
PROD_INTEGRATION_KEY="eaf1bae1-661d-493c-bfb3-7c35bdea2bb3"

# Get the prod private key (base64 encoded) from local file or Justin
# Option 1: From local file
PROD_PRIVATE_KEY=$(cat /path/to/arrive_docusign/prod_private.key | base64)
# Option 2: Or set it directly if you have the base64 value

# Update the secret (userId and baaTemplateId are now in ConfigMap - see Step 2)
# NOTE: Only secrets go here. userId/baaTemplateId are set via ConfigMap patch.
aws secretsmanager update-secret --secret-id arrive/prod/docusign --secret-string "{
  \"integrationKey\": \"$PROD_INTEGRATION_KEY\",
  \"privateKeyBase64\": \"$PROD_PRIVATE_KEY\",
  \"webhookSecret\": \"$PROD_WEBHOOK_SECRET\",
  \"AWS_ACCESS_KEY_ID\": \"$PROD_AWS_KEY\",
  \"AWS_S3_BUCKET\": \"$PROD_S3_BUCKET\",
  \"AWS_SECRET_ACCESS_KEY\": \"$PROD_AWS_SECRET\",
  \"STORAGE_SIGNING_SECRET\": \"$PROD_STORAGE_SIGNING\"
}"
```

### Step 2: Patch ConfigMaps for Production

```bash
kubectl patch configmap arrive-api-config -n arrive-apis --type='json' -p='[
  {"op": "replace", "path": "/data/DOCUSIGN_AUTH_SERVER", "value": "https://account.docusign.com"},
  {"op": "replace", "path": "/data/DOCUSIGN_API_HOST", "value": "https://na4.docusign.net/restapi"},
  {"op": "replace", "path": "/data/DOCUSIGN_USER_ID", "value": "<PROD_USER_ID>"},
  {"op": "replace", "path": "/data/DOCUSIGN_BAA_TEMPLATE_ID", "value": "a5330494-d5bf-46c6-a720-42b661b98894"}
]'

kubectl patch configmap documents-config -n documents --type='json' -p='[
  {"op": "replace", "path": "/data/DOCUSIGN_AUTH_SERVER", "value": "https://account.docusign.com"},
  {"op": "replace", "path": "/data/DOCUSIGN_API_HOST", "value": "https://na4.docusign.net"},
  {"op": "replace", "path": "/data/DOCUSIGN_USER_ID", "value": "<PROD_USER_ID>"},
  {"op": "replace", "path": "/data/DOCUSIGN_BAA_TEMPLATE_ID", "value": "a5330494-d5bf-46c6-a720-42b661b98894"}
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

## Private Key Verification

These commands are specific to secret swap operations. For general config inspection, see [DOCUSIGN_CONFIG_GUIDE.md](DOCUSIGN_CONFIG_GUIDE.md).

### Compare hashes across environments (AWS Secrets Manager)

```bash
# MD5 hash comparison - same hash = same key
for env in dev test stage prod; do
  profile="${env}-admin"
  echo "=== $env ==="
  aws secretsmanager get-secret-value --secret-id arrive/$env/docusign --query SecretString --output text --profile $profile 2>/dev/null | jq -r '.privateKeyBase64' | md5 || echo "Error fetching"
done
```

### Compare private key hash between AWS Secrets Manager and pods

```bash
ENV=prod
PROFILE="${ENV}-admin"
echo "=== AWS Secrets Manager ($ENV) ==="
aws secretsmanager get-secret-value --secret-id arrive/$ENV/docusign --query SecretString --output text --profile $PROFILE | jq -r '.privateKeyBase64' | md5

echo "=== arrive-api pod ==="
kubectl exec deploy/arrive-api -n arrive-apis -- sh -c 'echo $DOCUSIGN_PRIVATE_KEY_BASE64' | md5

echo "=== documents pod ==="
kubectl exec deploy/documents -n documents -- sh -c 'echo $DOCUSIGN_PRIVATE_KEY_BASE64' | md5
```

### View decoded private key (PEM format check)

```bash
ENV=prod  # Change as needed: dev, test, stage, prod
PROFILE="${ENV}-admin"
aws secretsmanager get-secret-value --secret-id arrive/$ENV/docusign --query SecretString --output text --profile $PROFILE | jq -r '.privateKeyBase64' | base64 -d | head -5
echo "..."
aws secretsmanager get-secret-value --secret-id arrive/$ENV/docusign --query SecretString --output text --profile $PROFILE | jq -r '.privateKeyBase64' | base64 -d | tail -1
```

---

## Troubleshooting

For a full list of common DocuSign errors and fixes, see **Section 9 (Common Issues)** in [DOCUSIGN_CONFIG_GUIDE.md](DOCUSIGN_CONFIG_GUIDE.md).

Swap-specific issues:

- **no_valid_keys_or_signatures after swap**: The new private key doesn't match the RSA keypair in DocuSign Admin. Go to Apps and Keys → RSA Keypairs, generate a new pair, and update `privateKeyBase64` in AWS Secrets Manager.
- **Private key hash mismatch** between AWS Secrets Manager and pods: ExternalSecrets hasn't synced yet. Force-sync with `kubectl annotate externalsecret -n arrive-apis --all force-sync=$(date +%s) --overwrite` and restart pods.

---

## History

| Date | Change | By |
|------|--------|-----|
| Feb 5, 2026 | Generated new RSA keypair for prod integration key, granted consent for prod user (85b9c547-...) and demo no-reply user (b77c4645-...) | Evgeny + Justin |
| Jan 25, 2026 | Swapped PROD to use demo DocuSign temporarily | Evgeny |
| Jul 2025 | Moved userId and baaTemplateId from secrets to ConfigMaps | Evgeny |

