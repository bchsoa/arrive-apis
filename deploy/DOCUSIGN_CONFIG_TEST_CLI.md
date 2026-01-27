# DocuSign Configuration Test Commands

Use these commands to inspect DocuSign configuration across all environments.

---

## 1. Set Environment Context

First, switch to the environment you want to inspect:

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

---

## 2. Check DocuSign Config from arrive-api Pod

Shows all DOCUSIGN_* and ESIGN_* environment variables from the arrive-api deployment:

```bash
kubectl exec deploy/arrive-api -n arrive-apis -- env | grep -E "^(DOCUSIGN_|ESIGN_)" | sort
```

---

## 3. Check DocuSign Config from documents Pod

Shows all DOCUSIGN_* and ESIGN_* environment variables from the documents deployment:

```bash
kubectl exec deploy/documents -n documents -- env | grep -E "^(DOCUSIGN_|ESIGN_)" | sort
```

---

## 4. Complete One-Liners (Environment Switch + Config Check)

Copy-paste these to switch environment and check configs in one command.

### DEV - arrive-api:
```bash
echo "=== DEV: arrive-api DocuSign Config ===" && export AWS_PROFILE=dev-admin && aws eks update-kubeconfig --name sscawse1VAE-eks-1 --region us-east-1 2>/dev/null && kubectl exec deploy/arrive-api -n arrive-apis -- env | grep -E "^(DOCUSIGN_|ESIGN_)" | sort
```

### DEV - documents:
```bash
echo "=== DEV: documents DocuSign Config ===" && export AWS_PROFILE=dev-admin && aws eks update-kubeconfig --name sscawse1VAE-eks-1 --region us-east-1 2>/dev/null && kubectl exec deploy/documents -n documents -- env | grep -E "^(DOCUSIGN_|ESIGN_)" | sort
```

### TEST - arrive-api:
```bash
echo "=== TEST: arrive-api DocuSign Config ===" && export AWS_PROFILE=test-admin && aws eks update-kubeconfig --name sscawse1tae-eks-1 --region us-east-1 2>/dev/null && kubectl exec deploy/arrive-api -n arrive-apis -- env | grep -E "^(DOCUSIGN_|ESIGN_)" | sort
```

### TEST - documents:
```bash
echo "=== TEST: documents DocuSign Config ===" && export AWS_PROFILE=test-admin && aws eks update-kubeconfig --name sscawse1tae-eks-1 --region us-east-1 2>/dev/null && kubectl exec deploy/documents -n documents -- env | grep -E "^(DOCUSIGN_|ESIGN_)" | sort
```

### STAGE - arrive-api:
```bash
echo "=== STAGE: arrive-api DocuSign Config ===" && export AWS_PROFILE=stage-admin && aws eks update-kubeconfig --name sscawse1gae-eks-1 --region us-east-1 2>/dev/null && kubectl exec deploy/arrive-api -n arrive-apis -- env | grep -E "^(DOCUSIGN_|ESIGN_)" | sort
```

### STAGE - documents:
```bash
echo "=== STAGE: documents DocuSign Config ===" && export AWS_PROFILE=stage-admin && aws eks update-kubeconfig --name sscawse1gae-eks-1 --region us-east-1 2>/dev/null && kubectl exec deploy/documents -n documents -- env | grep -E "^(DOCUSIGN_|ESIGN_)" | sort
```

### PROD - arrive-api:
```bash
echo "=== PROD: arrive-api DocuSign Config ===" && export AWS_PROFILE=prod-admin && aws eks update-kubeconfig --name sscawse1pae-eks-1 --region us-east-1 2>/dev/null && kubectl exec deploy/arrive-api -n arrive-apis -- env | grep -E "^(DOCUSIGN_|ESIGN_)" | sort
```

### PROD - documents:
```bash
echo "=== PROD: documents DocuSign Config ===" && export AWS_PROFILE=prod-admin && aws eks update-kubeconfig --name sscawse1pae-eks-1 --region us-east-1 2>/dev/null && kubectl exec deploy/documents -n documents -- env | grep -E "^(DOCUSIGN_|ESIGN_)" | sort
```

---

## 5. Check All Environments at Once (arrive-api)

Run all 4 environments sequentially to compare DocuSign configs:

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

## 6. Check AWS Secrets Manager Values

These commands show the raw secret values stored in AWS Secrets Manager.

### DEV:
```bash
echo "=== DEV: AWS Secrets Manager - arrive/dev/docusign ===" && export AWS_PROFILE=dev-admin && aws secretsmanager get-secret-value --secret-id arrive/dev/docusign --query SecretString --output text | jq -r 'to_entries[] | select(.key != "privateKeyBase64") | "\(.key): \(.value)"' | sort
```

### TEST:
```bash
echo "=== TEST: AWS Secrets Manager - arrive/test/docusign ===" && export AWS_PROFILE=test-admin && aws secretsmanager get-secret-value --secret-id arrive/test/docusign --query SecretString --output text | jq -r 'to_entries[] | select(.key != "privateKeyBase64") | "\(.key): \(.value)"' | sort
```

### STAGE:
```bash
echo "=== STAGE: AWS Secrets Manager - arrive/stage/docusign ===" && export AWS_PROFILE=stage-admin && aws secretsmanager get-secret-value --secret-id arrive/stage/docusign --query SecretString --output text | jq -r 'to_entries[] | select(.key != "privateKeyBase64") | "\(.key): \(.value)"' | sort
```

### PROD:
```bash
echo "=== PROD: AWS Secrets Manager - arrive/prod/docusign ===" && export AWS_PROFILE=prod-admin && aws secretsmanager get-secret-value --secret-id arrive/prod/docusign --query SecretString --output text | jq -r 'to_entries[] | select(.key != "privateKeyBase64") | "\(.key): \(.value)"' | sort
```

---

## 7. Decode Private Key (First 100 chars for verification)

Shows first 100 characters of decoded private key to verify it looks correct (should start with `-----BEGIN RSA PRIVATE KEY-----`):

```bash
kubectl exec deploy/arrive-api -n arrive-apis -- sh -c 'echo $DOCUSIGN_PRIVATE_KEY_BASE64 | base64 -d | head -c 100'
```

---

## 8. Test DocuSign Authentication Directly

This command tests the JWT authentication flow from within a pod:

```bash
kubectl exec deploy/arrive-api -n arrive-apis -- node -e "
const docusign = require('docusign-esign');
const apiClient = new docusign.ApiClient();

const authServer = process.env.DOCUSIGN_AUTH_SERVER || 'https://account-d.docusign.com';
apiClient.setOAuthBasePath(authServer.replace('https://', ''));

const integrationKey = process.env.DOCUSIGN_INTEGRATION_KEY;
const userId = process.env.DOCUSIGN_USER_ID;
const scopes = (process.env.DOCUSIGN_SCOPES || 'signature impersonation').split(' ');
const privateKey = Buffer.from(process.env.DOCUSIGN_PRIVATE_KEY_BASE64, 'base64');

console.log('Testing DocuSign JWT Auth...');
console.log('Auth Server:', authServer);
console.log('Integration Key:', integrationKey);
console.log('User ID:', userId);
console.log('Scopes:', scopes);

apiClient.requestJWTUserToken(integrationKey, userId, scopes, privateKey, 3600)
  .then(results => {
    console.log('SUCCESS! Token received (first 50 chars):', results.body.access_token.substring(0, 50) + '...');
  })
  .catch(error => {
    console.log('FAILED:', error.message);
    if (error.response && error.response.body) {
      console.log('Error details:', JSON.stringify(error.response.body));
    }
  });
"
```

---

## Expected Values by Environment

| Config | DEV | TEST | STAGE | PROD |
|--------|-----|------|-------|------|
| **AUTH_SERVER** | `https://account-d.docusign.com` | `https://account-d.docusign.com` | `https://account-d.docusign.com` | `https://account.docusign.com` |
| **API_HOST** | `https://demo.docusign.net/restapi` | `https://demo.docusign.net/restapi` | `https://demo.docusign.net/restapi` | `https://na4.docusign.net/restapi` |
| **INTEGRATION_KEY** | `75d418d2-...` | `a3d814c3-...` | `a3d216ca-...` | `eaf1bae1-...` |
| **USER_ID** | DEV account user | DEV account user | DEV account user | **PROD account user** |

**CRITICAL:** The `USER_ID` must match the DocuSign account (DEV vs PROD). Using a DEV user ID with PROD auth server will cause 400 errors.

---

## DocuSign Account Types

| Account Type | Auth Server | API Host | Admin Portal |
|--------------|-------------|----------|--------------|
| **Development/Demo** | `account-d.docusign.com` | `demo.docusign.net` | `apps-d.docusign.com` |
| **Production** | `account.docusign.com` | `na4.docusign.net` (varies by region) | `apps.docusign.com` |

---

## Common Issues

1. **400 Bad Request on JWT Auth**: User ID doesn't exist in the target DocuSign account
2. **consent_required error**: User hasn't granted consent to the application
3. **invalid_grant**: Private key doesn't match the integration key's RSA keypair

