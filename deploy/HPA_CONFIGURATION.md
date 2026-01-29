# Horizontal Pod Autoscaler (HPA) Configuration

This document explains how to configure Horizontal Pod Autoscaler for Arrive microservices across all environments.

## Overview

HPA automatically scales the number of pod replicas based on observed CPU/memory utilization. This works alongside EKS Auto Mode's node-level autoscaling:

```
Traffic ↑ → Pod CPU/Memory ↑ → HPA scales pods → EKS Auto Mode scales nodes
Traffic ↓ → Pod CPU/Memory ↓ → HPA scales down pods → EKS Auto Mode scales down nodes
```

### Two-Level Autoscaling

| Level | Component | What it does |
|-------|-----------|--------------|
| **Pod** | HPA | Scales pod replicas based on CPU/memory metrics |
| **Node** | EKS Auto Mode | Adds/removes EC2 nodes based on pending pods |

## Prerequisites

- **Metrics Server**: ✅ Already deployed in all EKS Auto Mode clusters
- **Resource requests**: ✅ Already configured in all `values.yaml` files

```yaml
# Example from values.yaml (already configured)
resources:
  requests:
    memory: "256Mi"
    cpu: "100m"
  limits:
    memory: "512Mi"
    cpu: "500m"
```

## Environment-Specific Configuration

### Recommended Settings by Environment

| Environment | HPA Enabled | Reason |
|-------------|-------------|--------|
| **Sandbox** | Optional | For testing HPA behavior |
| **Dev** | Yes | Good for load testing with k6 |
| **Test** | Yes | Validate scaling before stage |
| **Stage** | Yes | Production-like environment |
| **Prod** | Yes | Required for production resilience |

### Current HPA Settings by Environment

These values are set in the deploy workflows (`deploy-*.yml`) and represent the actual deployed configuration.

| Service | Sandbox | Dev | Test | Stage | Prod |
|---------|---------|-----|------|-------|------|
| `hsoa-appservice-arrive` | 1-100 | 1-100 | 2-200 | 2-50 | 2-200 |
| `hsoa-appservice-auth` | 1-100 | 1-100 | 2-200 | 2-50 | 2-200 |
| `hsoa-microservice-brokerage` | 1-100 | 1-100 | 2-200 | 2-50 | 2-200 |
| `hsoa-microservice-consumer` | 1-100 | 1-100 | 2-200 | 2-50 | 2-200 |
| `hsoa-microservice-documents` | 1-100 | 1-100 | 2-200 | 2-50 | 2-200 |
| `hsoa-microservice-messaging` | 1-100 | 1-100 | 2-200 | 2-50 | 2-200 |

**Note:** Test, Stage, and Prod always have `minReplicas=2` to ensure redundancy. Values updated based on load testing with `buyer-agreement.js` which required scaling up to 200 replicas under heavy load.

### Quick Reference: maxReplicas by Environment

| Environment | maxReplicas | Purpose |
|-------------|-------------|---------|
| **Sandbox** | 100 | Development testing |
| **Dev** | 100 | Development testing |
| **Test** | 200 | Load testing environment |
| **Stage** | 50 | Pre-production validation |
| **Prod** | 200 | Production capacity |

## Enabling HPA

### Option 1: Via GitHub Actions Workflow (Recommended)

Add these flags to the `helm upgrade` command in your deploy workflow:

```yaml
# Example: deploy-prod.yml
helm upgrade --install hsoa-appservice-arrive hsoa-appservice-arrive \
  --namespace arrive-apis \
  --set autoscaling.enabled=true \
  --set autoscaling.minReplicas=2 \
  --set autoscaling.maxReplicas=10 \
  # ... other existing flags
```

### Option 2: Manual Deployment

```bash
# Connect to cluster
aws eks update-kubeconfig --name <cluster-name> --region us-east-1

# Enable HPA for a service
helm upgrade hsoa-appservice-arrive deploy/charts/hsoa-appservice-arrive \
  --namespace arrive-apis \
  --reuse-values \
  --set autoscaling.enabled=true \
  --set autoscaling.minReplicas=2 \
  --set autoscaling.maxReplicas=10
```

### Option 3: Modify values.yaml (Not Recommended)

Only use this for permanent changes across all environments:

```yaml
autoscaling:
  enabled: true  # Changed from false
  minReplicas: 2
  maxReplicas: 10
```

## Configuration Reference

### All Parameters

| Parameter | Default | Description |
|-----------|---------|-------------|
| `autoscaling.enabled` | `false` | Enable/disable HPA |
| `autoscaling.minReplicas` | `1` | Minimum pod count (never scale below) |
| `autoscaling.maxReplicas` | `5` | Maximum pod count (never scale above) |
| `autoscaling.targetCPUUtilizationPercentage` | `70` | Target CPU % to trigger scaling |
| `autoscaling.targetMemoryUtilizationPercentage` | `80` | Target memory % to trigger scaling |
| `autoscaling.behavior.scaleUp.stabilizationWindowSeconds` | `0` | Wait before scaling up |
| `autoscaling.behavior.scaleDown.stabilizationWindowSeconds` | `300` | Wait before scaling down (5 min) |

### Default Scaling Behavior

```yaml
behavior:
  scaleDown:
    stabilizationWindowSeconds: 300  # 5 min cooldown
    policies:
      - type: Percent
        value: 10                    # Remove max 10% of pods
        periodSeconds: 60            # Per minute
  scaleUp:
    stabilizationWindowSeconds: 0    # No delay
    policies:
      - type: Percent
        value: 100                   # Can double pod count
        periodSeconds: 15
      - type: Pods
        value: 4                     # Or add 4 pods
        periodSeconds: 15
    selectPolicy: Max                # Use whichever adds more
```

**Why these defaults?**
- **Fast scale-up**: Respond quickly to traffic spikes
- **Slow scale-down**: Prevent flapping, avoid premature scale-down

## Workflow Examples

### Enable HPA for Prod (All Services)

Add to each deploy step in `.github/workflows/deploy-prod.yml`:

```yaml
# hsoa-appservice-arrive
helm upgrade --install hsoa-appservice-arrive hsoa-appservice-arrive \
  --set autoscaling.enabled=true \
  --set autoscaling.minReplicas=2 \
  --set autoscaling.maxReplicas=10 \
  # ... existing flags

# hsoa-appservice-auth
helm upgrade --install hsoa-appservice-auth hsoa-appservice-auth \
  --set autoscaling.enabled=true \
  --set autoscaling.minReplicas=2 \
  --set autoscaling.maxReplicas=5 \
  # ... existing flags

# hsoa-microservice-brokerage
helm upgrade --install hsoa-microservice-brokerage hsoa-microservice-brokerage \
  --set autoscaling.enabled=true \
  --set autoscaling.minReplicas=2 \
  --set autoscaling.maxReplicas=8 \
  # ... existing flags

# hsoa-microservice-consumer
helm upgrade --install hsoa-microservice-consumer hsoa-microservice-consumer \
  --set autoscaling.enabled=true \
  --set autoscaling.minReplicas=2 \
  --set autoscaling.maxReplicas=5 \
  # ... existing flags

# hsoa-microservice-documents
helm upgrade --install hsoa-microservice-documents hsoa-microservice-documents \
  --set autoscaling.enabled=true \
  --set autoscaling.minReplicas=2 \
  --set autoscaling.maxReplicas=5 \
  # ... existing flags

# hsoa-microservice-messaging
helm upgrade --install hsoa-microservice-messaging hsoa-microservice-messaging \
  --set autoscaling.enabled=true \
  --set autoscaling.minReplicas=2 \
  --set autoscaling.maxReplicas=3 \
  # ... existing flags
```

## Live HPA Adjustments (kubectl patch)

Use these commands to adjust HPA settings on a running cluster without redeploying.

### Patch maxReplicas (All Services)

```bash
# Set maxReplicas=200 for all services
kubectl patch hpa arrive-api -n arrive-apis --patch '{"spec":{"maxReplicas":200}}'
kubectl patch hpa auth -n authservice --patch '{"spec":{"maxReplicas":200}}'
kubectl patch hpa brokerage -n brokerage --patch '{"spec":{"maxReplicas":200}}'
kubectl patch hpa consumer -n consumer --patch '{"spec":{"maxReplicas":200}}'
kubectl patch hpa documents -n documents --patch '{"spec":{"maxReplicas":200}}'
kubectl patch hpa messaging -n messaging --patch '{"spec":{"maxReplicas":200}}'
```

### Patch minReplicas (All Services)

```bash
# Set minReplicas=2 for all services (production redundancy)
kubectl patch hpa arrive-api -n arrive-apis --patch '{"spec":{"minReplicas":2}}'
kubectl patch hpa auth -n authservice --patch '{"spec":{"minReplicas":2}}'
kubectl patch hpa brokerage -n brokerage --patch '{"spec":{"minReplicas":2}}'
kubectl patch hpa consumer -n consumer --patch '{"spec":{"minReplicas":2}}'
kubectl patch hpa documents -n documents --patch '{"spec":{"minReplicas":2}}'
kubectl patch hpa messaging -n messaging --patch '{"spec":{"minReplicas":2}}'

# Set minReplicas=1 for dev/sandbox (cost savings)
kubectl patch hpa arrive-api -n arrive-apis --patch '{"spec":{"minReplicas":1}}'
kubectl patch hpa auth -n authservice --patch '{"spec":{"minReplicas":1}}'
kubectl patch hpa brokerage -n brokerage --patch '{"spec":{"minReplicas":1}}'
kubectl patch hpa consumer -n consumer --patch '{"spec":{"minReplicas":1}}'
kubectl patch hpa documents -n documents --patch '{"spec":{"minReplicas":1}}'
kubectl patch hpa messaging -n messaging --patch '{"spec":{"minReplicas":1}}'
```

### Patch Both min and max Together

```bash
# Example: Set min=2, max=100 for arrive-api
kubectl patch hpa arrive-api -n arrive-apis --patch '{"spec":{"minReplicas":2,"maxReplicas":100}}'
```

## Monitoring HPA

### Check HPA Status

```bash
# All namespaces
kubectl get hpa -A

# Specific namespace
kubectl get hpa -n arrive-apis

# Watch real-time scaling
kubectl get hpa -n arrive-apis -w

# Detailed info
kubectl describe hpa arrive-api -n arrive-apis
```

### Example Output

```
NAME         REFERENCE              TARGETS           MINPODS   MAXPODS   REPLICAS   AGE
arrive-api   Deployment/arrive-api  45%/70%, 30%/80%  2         10        3          5m
```

- `TARGETS`: Current CPU%/Target%, Current Memory%/Target%
- `REPLICAS`: Current pod count

## Integration with k6 Load Testing

Use Drew's k6 load tests (`arrive-quality` repo) to validate HPA behavior:

### Step-by-Step Load Test

```bash
# 1. Enable HPA on dev environment (if not already)
helm upgrade hsoa-appservice-arrive deploy/charts/hsoa-appservice-arrive \
  --namespace arrive-apis \
  --reuse-values \
  --set autoscaling.enabled=true \
  --set autoscaling.minReplicas=1 \
  --set autoscaling.maxReplicas=5

# 2. Watch HPA in one terminal
kubectl get hpa -n arrive-apis -w

# 3. Run k6 load test in another terminal
cd /path/to/arrive-quality/load-tests
k6 cloud -e VUS=100 -e ENV=dev -e JWT_TOKEN="..." scripts/api-dashboard.js

# 4. View results in Grafana Cloud
# https://drewdennis1.grafana.net
```

### Expected Behavior

| VUs | Expected Pods | Notes |
|-----|---------------|-------|
| 10 | 1-2 | Baseline traffic |
| 50 | 2-3 | Moderate load |
| 100 | 3-5 | High load |
| 200+ | 5-10 | Stress test (may hit limits) |

## Troubleshooting

### HPA shows "unknown" for metrics

```bash
# Check metrics-server
kubectl get pods -n kube-system | grep metrics-server

# Check pod metrics are available
kubectl top pods -n arrive-apis

# Verify resource requests are set
kubectl get deployment arrive-api -n arrive-apis -o yaml | grep -A 10 resources
```

### Pods not scaling up

1. Check if `maxReplicas` is reached: `kubectl get hpa -n arrive-apis`
2. Check node capacity: `kubectl get nodes`
3. Check for pending pods: `kubectl get pods -n arrive-apis | grep Pending`
4. Check events: `kubectl describe hpa arrive-api -n arrive-apis`

### Pods scaling too aggressively

```bash
# Increase stabilization window
helm upgrade hsoa-appservice-arrive deploy/charts/hsoa-appservice-arrive \
  --reuse-values \
  --set autoscaling.behavior.scaleUp.stabilizationWindowSeconds=60 \
  --set autoscaling.behavior.scaleDown.stabilizationWindowSeconds=600
```

### Database connection limits

When scaling database-connected services (brokerage, consumer, documents, auth), ensure RDS connection limits can handle:

```
max_connections >= maxReplicas * connection_pool_size_per_pod
```

## Security Considerations

- **Prod minReplicas ≥ 2**: Always maintain redundancy
- **Rate-limited APIs**: Keep maxReplicas low for messaging (SendGrid/Twilio) and documents (DocuSign)
- **Database connections**: Monitor RDS connection count when scaling

---

## Resource Requests & Limits

HPA requires resource **requests** to calculate utilization percentages. All services have defaults in `values.yaml`.

### Current Defaults (All Services)

```yaml
resources:
  requests:
    memory: "256Mi"
    cpu: "100m"
  limits:
    memory: "512Mi"
    cpu: "500m"
```

### Recommended Settings by Service

| Service | CPU Request | CPU Limit | Memory Request | Memory Limit | Notes |
|---------|-------------|-----------|----------------|--------------|-------|
| **arrive** | 200m | 1000m | 512Mi | 1Gi | API gateway, handles all traffic |
| **auth** | 100m | 500m | 256Mi | 512Mi | Lightweight, Cognito calls |
| **brokerage** | 200m | 1000m | 512Mi | 1Gi | Heavy DB queries, business logic |
| **consumer** | 100m | 500m | 256Mi | 512Mi | Moderate DB usage |
| **documents** | 150m | 750m | 384Mi | 768Mi | DocuSign API, PDF processing |
| **messaging** | 100m | 500m | 256Mi | 512Mi | SendGrid/Twilio API calls |

### How to Determine Resource Needs

```bash
# 1. Check current pod resource usage
kubectl top pods -n arrive-apis

# 2. Check historical usage (if Prometheus/Grafana available)
# Look at CPU/memory graphs over 7 days

# 3. Run k6 load test and monitor
kubectl top pods -n arrive-apis -w  # Watch during load test
```

### Tuning Process

1. **Start with defaults** - Current values are safe starting points
2. **Run load tests** - Use k6 to simulate realistic traffic
3. **Monitor during load** - Watch `kubectl top pods` for actual usage
4. **Set requests = p95 usage** - Requests should be ~95th percentile of normal usage
5. **Set limits = 2x requests** - Allow burst headroom
6. **Iterate** - Adjust based on production observations

### Override Resources per Environment

```bash
helm upgrade --install hsoa-appservice-arrive hsoa-appservice-arrive \
  --set resources.requests.cpu=200m \
  --set resources.requests.memory=512Mi \
  --set resources.limits.cpu=1000m \
  --set resources.limits.memory=1Gi
```

### Signs You Need to Adjust

| Symptom | Problem | Fix |
|---------|---------|-----|
| Pods pending (Insufficient cpu/memory) | Requests too high | Lower requests |
| OOMKilled pods | Memory limit too low | Increase memory limit |
| CPU throttling (slow responses) | CPU limit too low | Increase CPU limit |
| HPA not scaling up | Requests too high (usage never reaches 70%) | Lower CPU/memory requests |
| HPA scaling too aggressively | Requests too low | Increase requests |

## Quick Reference

### Enable HPA via Helm

```bash
--set autoscaling.enabled=true \
--set autoscaling.minReplicas=2 \
--set autoscaling.maxReplicas=10
```

### Verify HPA is working

```bash
kubectl get hpa -A
```

### EKS Cluster Names

| Environment | Cluster Name |
|-------------|--------------|
| Sandbox | sscawse1bae-eks-1 |
| Dev | TBD |
| Test | TBD |
| Stage | TBD |
| Prod | sscawse1pae-eks-1 |

## Related Documentation

- [Kubernetes HPA](https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/)
- [EKS Auto Mode](https://docs.aws.amazon.com/eks/latest/userguide/automode.html)
- [k6 Load Testing](https://github.com/HomeServicesOfAmerica/arrive-quality/tree/main/load-tests)
