# DocuSign Configuration Guide

Comprehensive reference for inspecting, updating, and testing DocuSign configuration across all environments.

> **Architecture Note:** `DOCUSIGN_USER_ID` and `DOCUSIGN_BAA_TEMPLATE_ID` are in ConfigMaps (not secrets). Only `integrationKey`, `privateKeyBase64`, and `webhookSecret` remain in AWS Secrets Manager. Developers can update user ID and template ID via Rancher UI (Storage → ConfigMaps → Edit) or `k patch configmap` in Rancher kubectl shell (`k` is the default alias for `kubectl`).

> **Shared Configs:** Sandbox, dev, test, and stage all share the same dev DocuSign integration key, private key, user ID, and BAA template ID. Only **prod** uses separate production DocuSign credentials.

> **For secret rotation** (integration key, private key, webhook secret), see [DOCUSIGN_SECRET_SWAP_PROCEDURE.md](DOCUSIGN_SECRET_SWAP_PROCEDURE.md).

---

## ConfigMap vs Secrets

| Parameter | Location | Editable via kubectl? |
|-----------|----------|----------------------|
| `DOCUSIGN_USER_ID` | **ConfigMap** | Yes |
| `DOCUSIGN_BAA_TEMPLATE_ID` | **ConfigMap** | Yes |
| `DOCUSIGN_AUTH_SERVER` | **ConfigMap** | Yes |
| `DOCUSIGN_API_HOST` | **ConfigMap** | Yes |
| `DOCUSIGN_API_VERSION` | **ConfigMap** | Yes |
| `DOCUSIGN_SCOPES` | **ConfigMap** | Yes |
| `DOCUSIGN_REDIRECT_URI` | **ConfigMap** | Yes |
| `DOCUSIGN_NUM_COBUYERS_ALLOWED` | **ConfigMap** | Yes |
| `DOCUSIGN_INTEGRATION_KEY` | Secret (AWS) | Requires AWS access |
| `DOCUSIGN_PRIVATE_KEY_BASE64` | Secret (AWS) | Requires AWS access |
| `ESIGN_WEBHOOK_SECRET` | Secret (AWS) | Requires AWS access |

### ConfigMap Names

| Namespace | ConfigMap Name | Service |
|-----------|---------------|---------|
| `arrive-apis` | `arrive-api-config` | hsoa-appservice-arrive |
| `documents` | `documents-config` | hsoa-microservice-documents |

---

## 1. Set Environment Context

```bash
# DEV
echo "=== Switching to DEV environment ===" && export AWS_PROFILE=dev-admin && aws eks update-kubeconfig --name sscawse1VAE-eks-1 --region us-east-1
```

```bash
# TEST
echo "=== Switching to TEST environment ===" && export AWS_PROFILE=test-admin && aws eks update-kubeconfig --name sscawse1tae-eks-1 --region us-east-1
```

```bash
# STAGE
echo "=== Switching to STAGE environment ===" && export AWS_PROFILE=stage-admin && aws eks update-kubeconfig --name sscawse1gae-eks-1 --region us-east-1
```

```bash
# PROD
echo "=== Switching to PROD environment ===" && export AWS_PROFILE=prod-admin && aws eks update-kubeconfig --name sscawse1pae-eks-1 --region us-east-1
```

```bash
# SANDBOX
echo "=== Switching to SANDBOX environment ===" && export AWS_PROFILE=sandbox-admin && aws eks update-kubeconfig --name sscawse1bae-eks-1 --region us-east-1
```

---

## 2. Inspect DocuSign Config

### From arrive-api pod

```bash
kubectl exec deploy/arrive-api -n arrive-apis -- env | grep -E "^(DOCUSIGN_|ESIGN_)" | sort
```

### From documents pod

```bash
kubectl exec deploy/documents -n documents -- env | grep -E "^(DOCUSIGN_|ESIGN_)" | sort
```

### One-liners (environment switch + config check)

#### DEV:
```bash
echo "=== DEV: arrive-api ===" && export AWS_PROFILE=dev-admin && aws eks update-kubeconfig --name sscawse1VAE-eks-1 --region us-east-1 2>/dev/null && kubectl exec deploy/arrive-api -n arrive-apis -- env | grep -E "^(DOCUSIGN_|ESIGN_)" | sort
```
```bash
echo "=== DEV: documents ===" && export AWS_PROFILE=dev-admin && aws eks update-kubeconfig --name sscawse1VAE-eks-1 --region us-east-1 2>/dev/null && kubectl exec deploy/documents -n documents -- env | grep -E "^(DOCUSIGN_|ESIGN_)" | sort
```

#### TEST:
```bash
echo "=== TEST: arrive-api ===" && export AWS_PROFILE=test-admin && aws eks update-kubeconfig --name sscawse1tae-eks-1 --region us-east-1 2>/dev/null && kubectl exec deploy/arrive-api -n arrive-apis -- env | grep -E "^(DOCUSIGN_|ESIGN_)" | sort
```
```bash
echo "=== TEST: documents ===" && export AWS_PROFILE=test-admin && aws eks update-kubeconfig --name sscawse1tae-eks-1 --region us-east-1 2>/dev/null && kubectl exec deploy/documents -n documents -- env | grep -E "^(DOCUSIGN_|ESIGN_)" | sort
```

#### STAGE:
```bash
echo "=== STAGE: arrive-api ===" && export AWS_PROFILE=stage-admin && aws eks update-kubeconfig --name sscawse1gae-eks-1 --region us-east-1 2>/dev/null && kubectl exec deploy/arrive-api -n arrive-apis -- env | grep -E "^(DOCUSIGN_|ESIGN_)" | sort
```
```bash
echo "=== STAGE: documents ===" && export AWS_PROFILE=stage-admin && aws eks update-kubeconfig --name sscawse1gae-eks-1 --region us-east-1 2>/dev/null && kubectl exec deploy/documents -n documents -- env | grep -E "^(DOCUSIGN_|ESIGN_)" | sort
```

#### PROD:
```bash
echo "=== PROD: arrive-api ===" && export AWS_PROFILE=prod-admin && aws eks update-kubeconfig --name sscawse1pae-eks-1 --region us-east-1 2>/dev/null && kubectl exec deploy/arrive-api -n arrive-apis -- env | grep -E "^(DOCUSIGN_|ESIGN_)" | sort
```
```bash
echo "=== PROD: documents ===" && export AWS_PROFILE=prod-admin && aws eks update-kubeconfig --name sscawse1pae-eks-1 --region us-east-1 2>/dev/null && kubectl exec deploy/documents -n documents -- env | grep -E "^(DOCUSIGN_|ESIGN_)" | sort
```

### All environments at once (arrive-api)

```bash
echo "========================================" && \
echo "=== DEV: arrive-api DocuSign Config ===" && \
echo "========================================" && \
export AWS_PROFILE=dev-admin && aws eks update-kubeconfig --name sscawse1VAE-eks-1 --region us-east-1 2>/dev/null && \
kubectl exec deploy/arrive-api -n arrive-apis -- env 2>/dev/null | grep -E "^(DOCUSIGN_|ESIGN_)" | sort && \
echo "" && \
echo "========================================" && \
echo "=== TEST: arrive-api DocuSign Config ===" && \
echo "========================================" && \
export AWS_PROFILE=test-admin && aws eks update-kubeconfig --name sscawse1tae-eks-1 --region us-east-1 2>/dev/null && \
kubectl exec deploy/arrive-api -n arrive-apis -- env 2>/dev/null | grep -E "^(DOCUSIGN_|ESIGN_)" | sort && \
echo "" && \
echo "========================================" && \
echo "=== STAGE: arrive-api DocuSign Config ===" && \
echo "========================================" && \
export AWS_PROFILE=stage-admin && aws eks update-kubeconfig --name sscawse1gae-eks-1 --region us-east-1 2>/dev/null && \
kubectl exec deploy/arrive-api -n arrive-apis -- env 2>/dev/null | grep -E "^(DOCUSIGN_|ESIGN_)" | sort && \
echo "" && \
echo "========================================" && \
echo "=== PROD: arrive-api DocuSign Config ===" && \
echo "========================================" && \
export AWS_PROFILE=prod-admin && aws eks update-kubeconfig --name sscawse1pae-eks-1 --region us-east-1 2>/dev/null && \
kubectl exec deploy/arrive-api -n arrive-apis -- env 2>/dev/null | grep -E "^(DOCUSIGN_|ESIGN_)" | sort
```

---

## 3. Check AWS Secrets Manager

```bash
# DEV
echo "=== DEV ===" && export AWS_PROFILE=dev-admin && aws secretsmanager get-secret-value --secret-id arrive/dev/docusign --query SecretString --output text | jq -r 'to_entries[] | select(.key != "privateKeyBase64") | "\(.key): \(.value)"' | sort
```

```bash
# TEST
echo "=== TEST ===" && export AWS_PROFILE=test-admin && aws secretsmanager get-secret-value --secret-id arrive/test/docusign --query SecretString --output text | jq -r 'to_entries[] | select(.key != "privateKeyBase64") | "\(.key): \(.value)"' | sort
```

```bash
# STAGE
echo "=== STAGE ===" && export AWS_PROFILE=stage-admin && aws secretsmanager get-secret-value --secret-id arrive/stage/docusign --query SecretString --output text | jq -r 'to_entries[] | select(.key != "privateKeyBase64") | "\(.key): \(.value)"' | sort
```

```bash
# PROD
echo "=== PROD ===" && export AWS_PROFILE=prod-admin && aws secretsmanager get-secret-value --secret-id arrive/prod/docusign --query SecretString --output text | jq -r 'to_entries[] | select(.key != "privateKeyBase64") | "\(.key): \(.value)"' | sort
```

---

## 4. Decode Private Key (verification)

Shows first 100 characters of decoded private key (should start with `-----BEGIN RSA PRIVATE KEY-----`):

```bash
kubectl exec deploy/arrive-api -n arrive-apis -- sh -c 'echo $DOCUSIGN_PRIVATE_KEY_BASE64 | base64 -d | head -c 100'
```

---

## 5. Update ConfigMap Values

Two methods: Rancher UI (no CLI needed) or kubectl.

### Method A: Rancher UI

1. Open **Rancher** → select the target cluster
2. Go to **Storage → ConfigMaps**
3. Find `arrive-api-config` (namespace: `arrive-apis`) or `documents-config` (namespace: `documents`)
4. Click **Edit** (⋮ menu or pencil icon)
5. Update the value for `DOCUSIGN_BAA_TEMPLATE_ID`, `DOCUSIGN_USER_ID`, etc.
6. Click **Save**
7. Go to **Workloads → Deployments**
8. Find `arrive-api` or `documents` and click **Restart** (⋮ menu → Redeploy)

> Remember to update **both** `arrive-api-config` and `documents-config` to keep them in sync.

### Method B: kubectl / Rancher kubectl shell

> In Rancher kubectl shell, `k` is the default alias for `kubectl`.

#### Promote BAA Template ID

The most common operation — promoting a new template ID after testing:

```bash
# 1. View current template ID
k get configmap arrive-api-config -n arrive-apis -o jsonpath='{.data.DOCUSIGN_BAA_TEMPLATE_ID}' && echo
k get configmap documents-config -n documents -o jsonpath='{.data.DOCUSIGN_BAA_TEMPLATE_ID}' && echo

# 2. Update template ID in both services
NEW_TEMPLATE_ID="your-new-template-id-here"

k patch configmap arrive-api-config -n arrive-apis --type='json' \
  -p="[{\"op\": \"replace\", \"path\": \"/data/DOCUSIGN_BAA_TEMPLATE_ID\", \"value\": \"$NEW_TEMPLATE_ID\"}]"

k patch configmap documents-config -n documents --type='json' \
  -p="[{\"op\": \"replace\", \"path\": \"/data/DOCUSIGN_BAA_TEMPLATE_ID\", \"value\": \"$NEW_TEMPLATE_ID\"}]"

# 3. Restart deployments to pick up the change
k rollout restart deployment/arrive-api -n arrive-apis
k rollout restart deployment/documents -n documents

# 4. Wait for rollout
k rollout status deployment/arrive-api -n arrive-apis
k rollout status deployment/documents -n documents
```

#### Update User ID

```bash
NEW_USER_ID="new-user-id-here"

k patch configmap arrive-api-config -n arrive-apis --type='json' \
  -p="[{\"op\": \"replace\", \"path\": \"/data/DOCUSIGN_USER_ID\", \"value\": \"$NEW_USER_ID\"}]"

k patch configmap documents-config -n documents --type='json' \
  -p="[{\"op\": \"replace\", \"path\": \"/data/DOCUSIGN_USER_ID\", \"value\": \"$NEW_USER_ID\"}]"

k rollout restart deployment/arrive-api -n arrive-apis
k rollout restart deployment/documents -n documents
```

> **Warning:** The `USER_ID` must match the DocuSign account type. A demo account user ID won't work with a production auth server (causes 400 errors).

#### Bulk Update (Multiple Fields)

```bash
k patch configmap arrive-api-config -n arrive-apis --type='json' -p='[
  {"op": "replace", "path": "/data/DOCUSIGN_USER_ID", "value": "<new-user-id>"},
  {"op": "replace", "path": "/data/DOCUSIGN_BAA_TEMPLATE_ID", "value": "<new-template-id>"},
  {"op": "replace", "path": "/data/DOCUSIGN_AUTH_SERVER", "value": "https://account-d.docusign.com"},
  {"op": "replace", "path": "/data/DOCUSIGN_API_HOST", "value": "https://demo.docusign.net/restapi"}
]'

k patch configmap documents-config -n documents --type='json' -p='[
  {"op": "replace", "path": "/data/DOCUSIGN_USER_ID", "value": "<new-user-id>"},
  {"op": "replace", "path": "/data/DOCUSIGN_BAA_TEMPLATE_ID", "value": "<new-template-id>"},
  {"op": "replace", "path": "/data/DOCUSIGN_AUTH_SERVER", "value": "https://account-d.docusign.com"},
  {"op": "replace", "path": "/data/DOCUSIGN_API_HOST", "value": "https://demo.docusign.net"}
]'

k rollout restart deployment/arrive-api -n arrive-apis
k rollout restart deployment/documents -n documents
```

#### Verify After Update

```bash
k exec deploy/arrive-api -n arrive-apis -- env | grep -E "^(DOCUSIGN_|ESIGN_)" | sort
k exec deploy/documents -n documents -- env | grep -E "^(DOCUSIGN_|ESIGN_)" | sort
```

---

## 6. Test DocuSign JWT Authentication

> **WARNING:** Always use `process.env.DOCUSIGN_AUTH_SERVER` — never hardcode `account.docusign.com` or `account-d.docusign.com`. Hardcoding the wrong auth server causes `issuer_not_found` errors.

### From arrive-api pod:

```bash
kubectl exec deploy/arrive-api -n arrive-apis -- node -e "
const docusign = require('docusign-esign');
const apiClient = new docusign.ApiClient();
const authServer = process.env.DOCUSIGN_AUTH_SERVER;
apiClient.setOAuthBasePath(authServer.replace('https://', ''));
const integrationKey = process.env.DOCUSIGN_INTEGRATION_KEY;
const userId = process.env.DOCUSIGN_USER_ID;
const raw = process.env.DOCUSIGN_SCOPES || 'signature,impersonation';
const scopes = raw.includes(',') ? raw.split(',').map(s => s.trim()) : raw.split(' ');
const privateKey = Buffer.from(process.env.DOCUSIGN_PRIVATE_KEY_BASE64, 'base64');
console.log('Auth Server:', authServer);
console.log('Integration Key:', integrationKey);
console.log('User ID:', userId);
console.log('Scopes:', scopes);
apiClient.requestJWTUserToken(integrationKey, userId, scopes, privateKey, 3600)
  .then(r => console.log('SUCCESS! Token:', r.body.access_token.substring(0, 50) + '...'))
  .catch(e => {
    console.log('FAILED:', e.message);
    if (e.response) {
      console.log('Status:', e.response.status);
      console.log('Body:', JSON.stringify(e.response.body || e.response.data));
    }
  });
"
```

### From documents pod:

```bash
kubectl exec deploy/documents -n documents -- node -e "
const docusign = require('docusign-esign');
const apiClient = new docusign.ApiClient();
const authServer = process.env.DOCUSIGN_AUTH_SERVER;
apiClient.setOAuthBasePath(authServer.replace('https://', ''));
const integrationKey = process.env.DOCUSIGN_INTEGRATION_KEY;
const userId = process.env.DOCUSIGN_USER_ID;
const raw = process.env.DOCUSIGN_SCOPES || 'signature,impersonation';
const scopes = raw.includes(',') ? raw.split(',').map(s => s.trim()) : raw.split(' ');
const privateKey = Buffer.from(process.env.DOCUSIGN_PRIVATE_KEY_BASE64, 'base64');
console.log('Auth Server:', authServer);
console.log('Integration Key:', integrationKey);
console.log('User ID:', userId);
console.log('Scopes:', scopes);
apiClient.requestJWTUserToken(integrationKey, userId, scopes, privateKey, 3600)
  .then(r => console.log('SUCCESS! Token:', r.body.access_token.substring(0, 50) + '...'))
  .catch(e => {
    console.log('FAILED:', e.message);
    if (e.response) {
      console.log('Status:', e.response.status);
      console.log('Body:', JSON.stringify(e.response.body || e.response.data));
    }
  });
"
```

---

## 7. Expected Values by Environment

| Config | SANDBOX / DEV / TEST / STAGE | PROD |
|--------|-------------------------------|------|
| **AUTH_SERVER** | `https://account-d.docusign.com` | `https://account.docusign.com` |
| **API_HOST** | `https://demo.docusign.net/restapi` | `https://na4.docusign.net/restapi` |
| **INTEGRATION_KEY** | Shared dev key (from secret) | `eaf1bae1-...` (from secret) |
| **USER_ID** | Shared dev user (from ConfigMap) | **PROD account user** (from ConfigMap) |
| **BAA_TEMPLATE_ID** | Shared dev template (from ConfigMap) | Prod template (from ConfigMap) |

**CRITICAL:** The `USER_ID` must match the DocuSign account (DEV vs PROD). Using a DEV user ID with PROD auth server will cause 400 errors.

### DocuSign Account Types

| Account Type | Auth Server | API Host | Admin Portal |
|--------------|-------------|----------|--------------|
| **Development/Demo** | `account-d.docusign.com` | `demo.docusign.net` | `apps-d.docusign.com` |
| **Production** | `account.docusign.com` | `na4.docusign.net` (varies by region) | `apps.docusign.com` |

---

## 8. GitHub Environment Variables (Persistent Changes)

CI/CD workflows use **GitHub Environment variables** as the source of truth for `DOCUSIGN_USER_ID` and `DOCUSIGN_BAA_TEMPLATE_ID`. ConfigMap patches via kubectl are immediate but **temporary** — the next deploy will reset them to the GitHub Environment variable values.

To make changes **permanent across deploys**:

1. Go to **arrive-apis repo → Settings → Environments → `<env>`** (dev, test, stage, prod)
2. Add/update these variables:
   - `DOCUSIGN_USER_ID` — the DocuSign user ID for that environment
   - `DOCUSIGN_BAA_TEMPLATE_ID` — the BAA template ID for that environment
3. For sandbox (`deploy-sandbox.yml`), the deploy jobs use `environment: name: sandbox`, so the same environment-scoped variables apply.
4. For PR branches (`deploy-pr-branch.yml`), the deploy jobs don't have an environment scope, so use **repo-level variables**:
   - `SANDBOX_DOCUSIGN_USER_ID`
   - `SANDBOX_DOCUSIGN_BAA_TEMPLATE_ID`

The workflows reference these as `${{ vars.DOCUSIGN_USER_ID }}` (environment-scoped) or `${{ vars.SANDBOX_DOCUSIGN_USER_ID }}` (repo-level for PR branches only).

---

## 9. Common Issues

1. **issuer_not_found**: Integration key doesn't exist on the auth server you're hitting. Usually caused by hardcoding `account.docusign.com` (prod) when kubectl is pointed at a non-prod cluster. **Always use `process.env.DOCUSIGN_AUTH_SERVER`** in test commands.

2. **invalid_request**: OAuth request is malformed. Most common cause: `DOCUSIGN_SCOPES` is comma-separated (`signature,impersonation`) but the test command splits by space, producing `['signature,impersonation']` as a single invalid scope. The test commands above handle both formats automatically.

3. **consent_required**: The impersonated user hasn't granted consent. Have the user visit:
   ```
   https://{AUTH_SERVER}/oauth/auth?response_type=code&scope=signature%20impersonation&client_id={INTEGRATION_KEY}&redirect_uri=http://localhost:3000
   ```
   It will redirect to localhost:3000 and fail — that's OK. For demo: `AUTH_SERVER=account-d.docusign.com`. For prod: `AUTH_SERVER=account.docusign.com`.

4. **no_valid_keys_or_signatures**: Private key doesn't match any RSA keypair for the integration key. Generate a new keypair in DocuSign Admin → Apps and Keys → RSA Keypairs, then update `privateKeyBase64` in AWS Secrets Manager.

5. **400 Bad Request / invalid_grant**: User ID doesn't exist in the target DocuSign account (e.g., demo userId with prod auth server), or private key mismatch.

---

## Important Notes

- **ConfigMap changes require a pod restart** to take effect (`kubectl rollout restart`)
- **Always update BOTH namespaces** (`arrive-apis` and `documents`) to keep config in sync
- **Next CI/CD deploy will reset** ConfigMap values to what's in GitHub Environment variables — for permanent changes, update GitHub Environment variables (Section 8)
- For secret rotation (integration key, private key, webhook secret), see [DOCUSIGN_SECRET_SWAP_PROCEDURE.md](DOCUSIGN_SECRET_SWAP_PROCEDURE.md)
