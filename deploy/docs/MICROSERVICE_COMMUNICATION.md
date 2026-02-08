# Microservice Communication Guide

## Overview

Arrive APIs uses a microservices architecture where services communicate via HTTP within a Kubernetes cluster. This document explains how inter-service communication is configured.

## Kubernetes Service Discovery

Services communicate using Kubernetes DNS. The URL format is:

```
http://{service-name}.{namespace}.svc.cluster.local:{port}
```

### Example
```
http://brokerage.brokerage.svc.cluster.local:3100
```

## Service URLs

| Service | Namespace | Port | URL |
|---------|-----------|------|-----|
| arrive-api | arrive-apis | 3000 | `http://arrive-api.arrive-apis.svc.cluster.local:3000` |
| auth | authservice | 3001 | `http://auth.authservice.svc.cluster.local:3001` |
| brokerage | brokerage | 3100 | `http://brokerage.brokerage.svc.cluster.local:3100` |
| consumer | consumer | 3003 | `http://consumer.consumer.svc.cluster.local:3003` |
| messaging | messaging | 3004 | `http://messaging.messaging.svc.cluster.local:3004` |
| documents | documents | 3005 | `http://documents.documents.svc.cluster.local:3005` |

## Service Dependencies

### arrive-api (Gateway)
Calls all microservices:
- `BROKERAGE_SERVICE_URL`
- `CONSUMER_SERVICE_URL`
- `MESSAGING_SERVICE_URL`
- `AUTH_SERVICE_URL`
- `DOCUMENTS_SERVICE_URL`

### brokerage
- `AUTH_SERVICE_URL` - Creates users in auth service when adding parties to transactions
- `DOCUMENTS_SERVICE_URL` - Fetches document types for transactions (added Jan 2026)

### documents
- `BROKERAGE_SERVICE_URL` - Looks up transactions during webhook processing
- `AUTH_SERVICE_URL` - Looks up user details for email notifications
- `MESSAGING_SERVICE_URL` - Sends BAA completion emails

### consumer
- No inter-service dependencies (standalone)

### messaging
- No inter-service dependencies (calls external APIs: SendGrid, Twilio)

## Discovering Dependencies

### Quick Commands to Find Service Dependencies

Run these from the `arrive-apis` repo root:

```bash
# 1. Find all SERVICE_URL env vars the config loader supports
grep -n "SERVICE_URL" hsoa-library-config/src/loaders/config-loader.ts

# 2. Find which microservices import other service API modules
grep -r "@hsoa/hsoa-api-" --include="*.module.ts" hsoa-microservice-*/src/

# 3. Alternative: find all EnvLoader.getString calls for URLs
grep -r "url: EnvLoader.getString" --include="*.ts" hsoa-library-config/
```

### Example Output (Jan 2026)

```bash
$ grep -r "@hsoa/hsoa-api-" --include="*.module.ts" hsoa-microservice-*/src/
hsoa-microservice-brokerage/src/modules/transaction-documents/transaction-documents.module.ts:import { DocumentsApiModule } from '@hsoa/hsoa-api-documents';
hsoa-microservice-brokerage/src/modules/transactions/transactions.module.ts:import { AuthApiModule } from '@hsoa/hsoa-api-auth';
hsoa-microservice-brokerage/src/modules/transactions/transactions.module.ts:import { DocumentsApiModule } from '@hsoa/hsoa-api-documents';
hsoa-microservice-documents/src/modules/documents/documents.module.ts:import { BrokerageApiModule } from '@hsoa/hsoa-api-brokerage';
hsoa-microservice-documents/src/modules/documents/documents.module.ts:import { AuthApiModule, UserClient } from '@hsoa/hsoa-api-auth';
hsoa-microservice-documents/src/modules/documents/documents.module.ts:import { MessagingApiModule, EmailClient } from '@hsoa/hsoa-api-messaging';
```

**Translation:**
- **brokerage** needs: `DOCUMENTS_SERVICE_URL`, `AUTH_SERVICE_URL`
- **documents** needs: `BROKERAGE_SERVICE_URL`, `AUTH_SERVICE_URL`, `MESSAGING_SERVICE_URL`

---

## Configuration

### Environment Variables

Each service reads URLs from environment variables with localhost defaults:

```typescript
// hsoa-library-config/src/loaders/config-loader.ts
brokerage: {
  url: EnvLoader.getString('BROKERAGE_SERVICE_URL', 'http://localhost:3100'),
}
```

**Important:** If not configured, services default to `localhost` which fails in Kubernetes!

### Helm Charts

URLs are configured in:
1. `deploy/charts/{service}/values.yaml` - Default values
2. `.github/workflows/deploy-{env}.yml` - Environment-specific overrides

### Example Helm Override
```yaml
--set configMapValues.BROKERAGE_SERVICE_URL="http://brokerage.brokerage.svc.cluster.local:3100"
```

## PR Branch Environments

PR environments use dynamic namespaces. Use `${NAMESPACE}` variable:

```yaml
--set configMapValues.BROKERAGE_SERVICE_URL="http://brokerage.${NAMESPACE}.svc.cluster.local:3100"
```

## Troubleshooting

### Service Can't Find Another Service

1. Check if the URL is configured in the pod's environment:
   ```bash
   kubectl exec -n {namespace} deployment/{service} -- env | grep SERVICE_URL
   ```

2. Verify the target service is running:
   ```bash
   kubectl get pods -n {target-namespace}
   ```

3. Test connectivity from inside the pod:
   ```bash
   kubectl exec -n {namespace} deployment/{service} -- wget -qO- http://brokerage.brokerage.svc.cluster.local:3100/health
   ```

### Common Issues

| Issue | Cause | Fix |
|-------|-------|-----|
| `localhost` in error | URL not configured | Add `*_SERVICE_URL` to workflow |
| Connection refused | Service not running | Check target pod status |
| DNS resolution failed | Wrong namespace/name | Verify URL format |

## Adding New Service Dependencies

When a microservice needs to call another service:

1. Import the API module in your service module:
   ```typescript
   import { BrokerageApiModule } from '@hsoa/hsoa-api-brokerage';
   ```

2. Add the service URL to `values.yaml`:
   ```yaml
   configMapValues:
     BROKERAGE_SERVICE_URL: "http://brokerage.brokerage.svc.cluster.local:3100"
   ```

3. Add to each deploy workflow:
   ```yaml
   --set configMapValues.BROKERAGE_SERVICE_URL="http://brokerage.brokerage.svc.cluster.local:3100"
   ```

## Connectivity Testing (Rancher Shell)

Use Rancher's "Execute Shell" feature to test connectivity between services.

### Quick Health Check Commands

Run these from inside any pod shell:

```bash
# Test arrive-api
wget -qO- http://arrive-api.arrive-apis.svc.cluster.local:3000/health && echo " OK"

# Test auth
wget -qO- http://auth.authservice.svc.cluster.local:3001/health && echo " OK"

# Test brokerage
wget -qO- http://brokerage.brokerage.svc.cluster.local:3100/health && echo " OK"

# Test consumer
wget -qO- http://consumer.consumer.svc.cluster.local:3003/health && echo " OK"

# Test messaging
wget -qO- http://messaging.messaging.svc.cluster.local:3004/health && echo " OK"

# Test documents
wget -qO- http://documents.documents.svc.cluster.local:3005/health && echo " OK"
```

### Full Connectivity Test (copy entire block)

```bash
echo "=== Microservice Connectivity Test ==="
echo ""
echo -n "arrive-api:  "; wget -qO- --timeout=5 http://arrive-api.arrive-apis.svc.cluster.local:3000/health 2>/dev/null && echo "OK" || echo "FAILED"
echo -n "auth:        "; wget -qO- --timeout=5 http://auth.authservice.svc.cluster.local:3001/health 2>/dev/null && echo "OK" || echo "FAILED"
echo -n "brokerage:   "; wget -qO- --timeout=5 http://brokerage.brokerage.svc.cluster.local:3100/health 2>/dev/null && echo "OK" || echo "FAILED"
echo -n "consumer:    "; wget -qO- --timeout=5 http://consumer.consumer.svc.cluster.local:3003/health 2>/dev/null && echo "OK" || echo "FAILED"
echo -n "messaging:   "; wget -qO- --timeout=5 http://messaging.messaging.svc.cluster.local:3004/health 2>/dev/null && echo "OK" || echo "FAILED"
echo -n "documents:   "; wget -qO- --timeout=5 http://documents.documents.svc.cluster.local:3005/health 2>/dev/null && echo "OK" || echo "FAILED"
echo ""
echo "=== Test Complete ==="
```

### Check Environment Variables

```bash
env | grep SERVICE_URL
```

---

## Recommended: Proactive SERVICE_URL Configuration

> **Lesson Learned (Jan 27, 2026):** A developer added `DocumentsApiModule` to brokerage, but the deployment workflow didn't have `DOCUMENTS_SERVICE_URL` configured. This caused 503 errors in TEST that were difficult to diagnose.

### Proactive Approach

Configure **ALL** SERVICE_URLs for **ALL** microservices, even if not currently needed. This prevents outages when developers add new inter-service calls.

### Full SERVICE_URL Set (copy to each microservice deploy)

```yaml
--set configMapValues.AUTH_SERVICE_URL="http://auth.authservice.svc.cluster.local:3001" \
--set configMapValues.BROKERAGE_SERVICE_URL="http://brokerage.brokerage.svc.cluster.local:3100" \
--set configMapValues.CONSUMER_SERVICE_URL="http://consumer.consumer.svc.cluster.local:3003" \
--set configMapValues.MESSAGING_SERVICE_URL="http://messaging.messaging.svc.cluster.local:3004" \
--set configMapValues.DOCUMENTS_SERVICE_URL="http://documents.documents.svc.cluster.local:3005" \
```

### Current Configuration (Updated Jan 2026)

All microservices now have **proactive full-mesh** SERVICE_URL configuration, excluding self-references:

| Service | Configured SERVICE_URLs | Notes |
|---------|------------------------|-------|
| arrive-api | AUTH, BROKERAGE, CONSUMER, DOCUMENTS, MESSAGING | Gateway - needs all |
| auth | BROKERAGE, CONSUMER, DOCUMENTS, MESSAGING | No AUTH (self) |
| brokerage | AUTH, CONSUMER, DOCUMENTS, MESSAGING | No BROKERAGE (self) |
| consumer | AUTH, BROKERAGE, DOCUMENTS, MESSAGING | No CONSUMER (self) |
| documents | AUTH, BROKERAGE, CONSUMER, MESSAGING | No DOCUMENTS (self) |
| messaging | AUTH, BROKERAGE, CONSUMER, DOCUMENTS | No MESSAGING (self) |

**Configuration Locations:**
- `values.yaml` - Short URLs for PR builds (same namespace): `http://auth:3001`
- `deploy-*.yml` workflows - FQDNs for persistent envs: `http://auth.authservice.svc.cluster.local:3001`

### Kubectl Audit Command

Check what's configured in a running environment:

```bash
# Check all microservices at once
for ns in authservice brokerage consumer documents messaging; do
  echo "=== $ns ==="
  kubectl exec -n $ns deploy/${ns//service/} -- env 2>/dev/null | grep SERVICE_URL || echo "None"
done
```

---

## Incident: Missing DOCUMENTS_SERVICE_URL (Jan 27, 2026)

**Symptoms:**
- 503 errors on `/api/v1/agreements`
- Error: "Failed to fetch document type 88ab8fa7-e788-4557-a28d-8b35ab2b2910"

**Root Cause:**
- Developer added `DocumentsApiModule` to brokerage `transactions.module.ts`
- Deployment workflow (`deploy-test.yml`) didn't have `DOCUMENTS_SERVICE_URL`
- Brokerage defaulted to `localhost:3005` which doesn't exist in k8s

**Fix:**
```bash
# Temporary: patch configmap
kubectl patch configmap brokerage-config -n brokerage --type merge \
  -p '{"data":{"DOCUMENTS_SERVICE_URL":"http://documents.documents.svc.cluster.local:3005"}}'
kubectl rollout restart deploy/brokerage -n brokerage

# Permanent: add to deploy-*.yml workflows
```

**Prevention:**
- Configure ALL SERVICE_URLs proactively
- Run dependency discovery commands before deployments
- Add to PR checklist: "If adding `@hsoa/hsoa-api-*` import, update deploy workflows"

