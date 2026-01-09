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

### documents
- `BROKERAGE_SERVICE_URL` - Looks up transactions during webhook processing
- `AUTH_SERVICE_URL` - Looks up user details for email notifications
- `MESSAGING_SERVICE_URL` - Sends BAA completion emails

### consumer
- No inter-service dependencies (standalone)

### messaging
- No inter-service dependencies (calls external APIs: SendGrid, Twilio)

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

