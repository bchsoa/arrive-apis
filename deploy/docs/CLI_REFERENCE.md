# CLI Reference for Arrive APIs

Quick reference for common kubectl and helm commands used with Arrive microservices.

## Cluster Access

### Connect to EKS Cluster

```bash
# Sandbox
aws eks update-kubeconfig --name sscawse1bae-eks-1 --region us-east-1

# DEV
aws eks update-kubeconfig --name sscawse1VAE-eks-1 --region us-east-1
```

## Namespace Reference

| Service | Namespace |
|---------|-----------|
| hsoa-appservice-arrive | arrive-apis |
| hsoa-appservice-auth | authservice |
| hsoa-microservice-brokerage | brokerage |
| hsoa-microservice-consumer | consumer |
| hsoa-microservice-documents | documents |
| hsoa-microservice-messaging | messaging |

## Pod Operations

> **Tip**: Use `$(kubectl get po -n <ns> -o name | head -1)` to auto-select the first pod - no copy/paste needed!

```bash
# List pods in namespace
kubectl get pods -n arrive-apis

# Get pod logs (auto-select first pod)
kubectl logs -f $(kubectl get po -n arrive-apis -o name | head -1) -n arrive-apis

# Get previous container logs (after crash)
kubectl logs $(kubectl get po -n arrive-apis -o name | head -1) -n arrive-apis --previous

# Describe pod (events, status)
kubectl describe $(kubectl get po -n arrive-apis -o name | head -1) -n arrive-apis

# Exec into pod
kubectl exec -it $(kubectl get po -n arrive-apis -o name | head -1) -n arrive-apis -- /bin/sh

# Port forward for local testing
kubectl port-forward svc/arrive-api 3000:3000 -n arrive-apis

# Tail logs for ALL pods in a deployment
kubectl logs -f -l app.kubernetes.io/name=hsoa-appservice-arrive -n arrive-apis --all-containers
```

### Quick Pod Commands per Service

```bash
# arrive-apis
kubectl logs -f $(kubectl get po -n arrive-apis -o name | head -1) -n arrive-apis
kubectl exec -it $(kubectl get po -n arrive-apis -o name | head -1) -n arrive-apis -- /bin/sh

# authservice
kubectl logs -f $(kubectl get po -n authservice -o name | head -1) -n authservice
kubectl exec -it $(kubectl get po -n authservice -o name | head -1) -n authservice -- /bin/sh

# brokerage
kubectl logs -f $(kubectl get po -n brokerage -o name | head -1) -n brokerage
kubectl exec -it $(kubectl get po -n brokerage -o name | head -1) -n brokerage -- /bin/sh

# consumer
kubectl logs -f $(kubectl get po -n consumer -o name | head -1) -n consumer
kubectl exec -it $(kubectl get po -n consumer -o name | head -1) -n consumer -- /bin/sh

# documents
kubectl logs -f $(kubectl get po -n documents -o name | head -1) -n documents
kubectl exec -it $(kubectl get po -n documents -o name | head -1) -n documents -- /bin/sh

# messaging
kubectl logs -f $(kubectl get po -n messaging -o name | head -1) -n messaging
kubectl exec -it $(kubectl get po -n messaging -o name | head -1) -n messaging -- /bin/sh
```

## Deployment Operations

```bash
# View deployments
kubectl get deployments -n arrive-apis

# Check rollout status
kubectl rollout status deployment/arrive-api -n arrive-apis

# View rollout history
kubectl rollout history deployment/arrive-api -n arrive-apis

# Rollback to previous version
kubectl rollout undo deployment/arrive-api -n arrive-apis

# Restart pods (rolling restart)
kubectl rollout restart deployment/arrive-api -n arrive-apis

# Scale deployment manually
kubectl scale deployment/arrive-api --replicas=3 -n arrive-apis
```

## HPA Operations

```bash
# View HPA status
kubectl get hpa -A

# Watch HPA in real-time
kubectl get hpa -n arrive-apis -w

# Describe HPA (see events)
kubectl describe hpa arrive-api -n arrive-apis

# View pod resource usage
kubectl top pods -n arrive-apis
```

## Helm Operations

```bash
# List releases
helm list -A

# Get release values
helm get values hsoa-appservice-arrive -n arrive-apis

# Upgrade with reuse of existing values
helm upgrade hsoa-appservice-arrive deploy/charts/hsoa-appservice-arrive \
  --namespace arrive-apis \
  --reuse-values \
  --set <key>=<value>

# Dry-run to preview changes
helm upgrade hsoa-appservice-arrive deploy/charts/hsoa-appservice-arrive \
  --namespace arrive-apis \
  --reuse-values \
  --set autoscaling.enabled=true \
  --dry-run

# Template locally (debug)
helm template test deploy/charts/hsoa-appservice-arrive --set autoscaling.enabled=true

# Rollback helm release
helm rollback hsoa-appservice-arrive 1 -n arrive-apis
```

## Secrets & ConfigMaps

```bash
# View ConfigMap
kubectl get configmap arrive-api-config -n arrive-apis -o yaml

# View External Secret status
kubectl get externalsecret -n arrive-apis
kubectl describe externalsecret arrive-api-secrets -n arrive-apis
```

### Force Sync External Secrets (All Namespaces)

```bash
# Force sync all external secrets across all Arrive namespaces
for ns in arrive-apis authservice brokerage consumer documents messaging; do
  for es in $(kubectl get externalsecret -n $ns -o name 2>/dev/null); do
    echo "Syncing $es in $ns..."
    kubectl annotate $es -n $ns force-sync=$(date +%s) --overwrite
  done
done
```

## Debugging

```bash
# Get all resources in namespace
kubectl get all -n arrive-apis

# View events (sorted by time)
kubectl get events -n arrive-apis --sort-by='.lastTimestamp'

# Check node status
kubectl get nodes

# Check resource usage
kubectl top nodes
kubectl top pods -n arrive-apis
```

---

## Environment Quick Reference

| Environment | AWS Profile | EKS Cluster |
|-------------|-------------|-------------|
| Sandbox | sandbox-admin | sscawse1bae-eks-1 |
| Dev | dev-admin | sscawse1vae-eks-1 |
| Test | test-admin | sscawse1tae-eks-1 |
| Stage | stage-admin | sscawse1gae-eks-1 |
| Prod | prod-admin | sscawse1pae-eks-1 |

---

## Rancher Kubectl Shell Commands

> These commands work directly in Rancher's kubectl shell - no AWS profile or context switching needed.

### Check Errors - All Services

```bash
# Check errors across all Arrive namespaces
for ns in arrive-apis authservice brokerage consumer documents messaging; do
  echo "=== $ns ==="
  kubectl logs $(kubectl get po -n $ns -o name 2>/dev/null | head -1) -n $ns 2>/dev/null | grep -i "error" | tail -10
done
```

### Check Errors - Single Service

```bash
# arrive-apis
kubectl logs $(kubectl get po -n arrive-apis -o name | head -1) -n arrive-apis | grep -i "error" | tail -20

# authservice
kubectl logs $(kubectl get po -n authservice -o name | head -1) -n authservice | grep -i "error" | tail -20

# brokerage
kubectl logs $(kubectl get po -n brokerage -o name | head -1) -n brokerage | grep -i "error" | tail -20

# consumer
kubectl logs $(kubectl get po -n consumer -o name | head -1) -n consumer | grep -i "error" | tail -20

# documents
kubectl logs $(kubectl get po -n documents -o name | head -1) -n documents | grep -i "error" | tail -20

# messaging
kubectl logs $(kubectl get po -n messaging -o name | head -1) -n messaging | grep -i "error" | tail -20
```

### Follow Logs (Live)

```bash
# Follow arrive-apis logs
kubectl logs -f $(kubectl get po -n arrive-apis -o name | head -1) -n arrive-apis

# Follow documents logs
kubectl logs -f $(kubectl get po -n documents -o name | head -1) -n documents
```

### Pod Status - All Services

```bash
for ns in arrive-apis authservice brokerage consumer documents messaging; do
  echo "=== $ns ==="
  kubectl get pods -n $ns
done
```

### Restart All Services

```bash
for ns in arrive-apis authservice brokerage consumer documents messaging; do
  echo "Restarting $ns..."
  kubectl rollout restart deployment -n $ns
done
```

---

## Local CLI Commands (with AWS Profile)

> These commands are for running from your local terminal with AWS CLI configured.

### SANDBOX

```bash
# Connect to Sandbox
export AWS_PROFILE=sandbox-admin && aws eks update-kubeconfig --name sscawse1bae-eks-1 --region us-east-1

# arrive-apis errors
export AWS_PROFILE=sandbox-admin && aws eks update-kubeconfig --name sscawse1bae-eks-1 --region us-east-1 && kubectl logs $(kubectl get po -n arrive-apis -o name | head -1) -n arrive-apis | grep -i "error"

# authservice errors
export AWS_PROFILE=sandbox-admin && aws eks update-kubeconfig --name sscawse1bae-eks-1 --region us-east-1 && kubectl logs $(kubectl get po -n authservice -o name | head -1) -n authservice | grep -i "error"

# brokerage errors
export AWS_PROFILE=sandbox-admin && aws eks update-kubeconfig --name sscawse1bae-eks-1 --region us-east-1 && kubectl logs $(kubectl get po -n brokerage -o name | head -1) -n brokerage | grep -i "error"

# consumer errors
export AWS_PROFILE=sandbox-admin && aws eks update-kubeconfig --name sscawse1bae-eks-1 --region us-east-1 && kubectl logs $(kubectl get po -n consumer -o name | head -1) -n consumer | grep -i "error"

# documents errors
export AWS_PROFILE=sandbox-admin && aws eks update-kubeconfig --name sscawse1bae-eks-1 --region us-east-1 && kubectl logs $(kubectl get po -n documents -o name | head -1) -n documents | grep -i "error"

# messaging errors
export AWS_PROFILE=sandbox-admin && aws eks update-kubeconfig --name sscawse1bae-eks-1 --region us-east-1 && kubectl logs $(kubectl get po -n messaging -o name | head -1) -n messaging | grep -i "error"

# All services at once
export AWS_PROFILE=sandbox-admin && aws eks update-kubeconfig --name sscawse1bae-eks-1 --region us-east-1 && for ns in arrive-apis authservice brokerage consumer documents messaging; do echo "=== $ns ===" && kubectl logs $(kubectl get po -n $ns -o name 2>/dev/null | head -1) -n $ns 2>/dev/null | grep -i "error" | tail -5; done
```

### DEV

```bash
# Connect to Dev
export AWS_PROFILE=dev-admin && aws eks update-kubeconfig --name sscawse1vae-eks-1 --region us-east-1

# arrive-apis errors
export AWS_PROFILE=dev-admin && aws eks update-kubeconfig --name sscawse1vae-eks-1 --region us-east-1 && kubectl logs $(kubectl get po -n arrive-apis -o name | head -1) -n arrive-apis | grep -i "error"

# authservice errors
export AWS_PROFILE=dev-admin && aws eks update-kubeconfig --name sscawse1vae-eks-1 --region us-east-1 && kubectl logs $(kubectl get po -n authservice -o name | head -1) -n authservice | grep -i "error"

# brokerage errors
export AWS_PROFILE=dev-admin && aws eks update-kubeconfig --name sscawse1vae-eks-1 --region us-east-1 && kubectl logs $(kubectl get po -n brokerage -o name | head -1) -n brokerage | grep -i "error"

# consumer errors
export AWS_PROFILE=dev-admin && aws eks update-kubeconfig --name sscawse1vae-eks-1 --region us-east-1 && kubectl logs $(kubectl get po -n consumer -o name | head -1) -n consumer | grep -i "error"

# documents errors
export AWS_PROFILE=dev-admin && aws eks update-kubeconfig --name sscawse1vae-eks-1 --region us-east-1 && kubectl logs $(kubectl get po -n documents -o name | head -1) -n documents | grep -i "error"

# messaging errors
export AWS_PROFILE=dev-admin && aws eks update-kubeconfig --name sscawse1vae-eks-1 --region us-east-1 && kubectl logs $(kubectl get po -n messaging -o name | head -1) -n messaging | grep -i "error"

# All services at once
export AWS_PROFILE=dev-admin && aws eks update-kubeconfig --name sscawse1vae-eks-1 --region us-east-1 && for ns in arrive-apis authservice brokerage consumer documents messaging; do echo "=== $ns ===" && kubectl logs $(kubectl get po -n $ns -o name 2>/dev/null | head -1) -n $ns 2>/dev/null | grep -i "error" | tail -5; done
```

### TEST

```bash
# Connect to Test
export AWS_PROFILE=test-admin && aws eks update-kubeconfig --name sscawse1tae-eks-1 --region us-east-1

# arrive-apis errors
export AWS_PROFILE=test-admin && aws eks update-kubeconfig --name sscawse1tae-eks-1 --region us-east-1 && kubectl logs $(kubectl get po -n arrive-apis -o name | head -1) -n arrive-apis | grep -i "error"

# authservice errors
export AWS_PROFILE=test-admin && aws eks update-kubeconfig --name sscawse1tae-eks-1 --region us-east-1 && kubectl logs $(kubectl get po -n authservice -o name | head -1) -n authservice | grep -i "error"

# brokerage errors
export AWS_PROFILE=test-admin && aws eks update-kubeconfig --name sscawse1tae-eks-1 --region us-east-1 && kubectl logs $(kubectl get po -n brokerage -o name | head -1) -n brokerage | grep -i "error"

# consumer errors
export AWS_PROFILE=test-admin && aws eks update-kubeconfig --name sscawse1tae-eks-1 --region us-east-1 && kubectl logs $(kubectl get po -n consumer -o name | head -1) -n consumer | grep -i "error"

# documents errors
export AWS_PROFILE=test-admin && aws eks update-kubeconfig --name sscawse1tae-eks-1 --region us-east-1 && kubectl logs $(kubectl get po -n documents -o name | head -1) -n documents | grep -i "error"

# messaging errors
export AWS_PROFILE=test-admin && aws eks update-kubeconfig --name sscawse1tae-eks-1 --region us-east-1 && kubectl logs $(kubectl get po -n messaging -o name | head -1) -n messaging | grep -i "error"

# All services at once
export AWS_PROFILE=test-admin && aws eks update-kubeconfig --name sscawse1tae-eks-1 --region us-east-1 && for ns in arrive-apis authservice brokerage consumer documents messaging; do echo "=== $ns ===" && kubectl logs $(kubectl get po -n $ns -o name 2>/dev/null | head -1) -n $ns 2>/dev/null | grep -i "error" | tail -5; done
```

### STAGE

```bash
# Connect to Stage
export AWS_PROFILE=stage-admin && aws eks update-kubeconfig --name sscawse1gae-eks-1 --region us-east-1

# arrive-apis errors
export AWS_PROFILE=stage-admin && aws eks update-kubeconfig --name sscawse1gae-eks-1 --region us-east-1 && kubectl logs $(kubectl get po -n arrive-apis -o name | head -1) -n arrive-apis | grep -i "error"

# authservice errors
export AWS_PROFILE=stage-admin && aws eks update-kubeconfig --name sscawse1gae-eks-1 --region us-east-1 && kubectl logs $(kubectl get po -n authservice -o name | head -1) -n authservice | grep -i "error"

# brokerage errors
export AWS_PROFILE=stage-admin && aws eks update-kubeconfig --name sscawse1gae-eks-1 --region us-east-1 && kubectl logs $(kubectl get po -n brokerage -o name | head -1) -n brokerage | grep -i "error"

# consumer errors
export AWS_PROFILE=stage-admin && aws eks update-kubeconfig --name sscawse1gae-eks-1 --region us-east-1 && kubectl logs $(kubectl get po -n consumer -o name | head -1) -n consumer | grep -i "error"

# documents errors
export AWS_PROFILE=stage-admin && aws eks update-kubeconfig --name sscawse1gae-eks-1 --region us-east-1 && kubectl logs $(kubectl get po -n documents -o name | head -1) -n documents | grep -i "error"

# messaging errors
export AWS_PROFILE=stage-admin && aws eks update-kubeconfig --name sscawse1gae-eks-1 --region us-east-1 && kubectl logs $(kubectl get po -n messaging -o name | head -1) -n messaging | grep -i "error"

# All services at once
export AWS_PROFILE=stage-admin && aws eks update-kubeconfig --name sscawse1gae-eks-1 --region us-east-1 && for ns in arrive-apis authservice brokerage consumer documents messaging; do echo "=== $ns ===" && kubectl logs $(kubectl get po -n $ns -o name 2>/dev/null | head -1) -n $ns 2>/dev/null | grep -i "error" | tail -5; done
```

### PROD

```bash
# Connect to Prod
export AWS_PROFILE=prod-admin && aws eks update-kubeconfig --name sscawse1pae-eks-1 --region us-east-1

# arrive-apis errors
export AWS_PROFILE=prod-admin && aws eks update-kubeconfig --name sscawse1pae-eks-1 --region us-east-1 && kubectl logs $(kubectl get po -n arrive-apis -o name | head -1) -n arrive-apis | grep -i "error"

# authservice errors
export AWS_PROFILE=prod-admin && aws eks update-kubeconfig --name sscawse1pae-eks-1 --region us-east-1 && kubectl logs $(kubectl get po -n authservice -o name | head -1) -n authservice | grep -i "error"

# brokerage errors
export AWS_PROFILE=prod-admin && aws eks update-kubeconfig --name sscawse1pae-eks-1 --region us-east-1 && kubectl logs $(kubectl get po -n brokerage -o name | head -1) -n brokerage | grep -i "error"

# consumer errors
export AWS_PROFILE=prod-admin && aws eks update-kubeconfig --name sscawse1pae-eks-1 --region us-east-1 && kubectl logs $(kubectl get po -n consumer -o name | head -1) -n consumer | grep -i "error"

# documents errors
export AWS_PROFILE=prod-admin && aws eks update-kubeconfig --name sscawse1pae-eks-1 --region us-east-1 && kubectl logs $(kubectl get po -n documents -o name | head -1) -n documents | grep -i "error"

# messaging errors
export AWS_PROFILE=prod-admin && aws eks update-kubeconfig --name sscawse1pae-eks-1 --region us-east-1 && kubectl logs $(kubectl get po -n messaging -o name | head -1) -n messaging | grep -i "error"

# All services at once
export AWS_PROFILE=prod-admin && aws eks update-kubeconfig --name sscawse1pae-eks-1 --region us-east-1 && for ns in arrive-apis authservice brokerage consumer documents messaging; do echo "=== $ns ===" && kubectl logs $(kubectl get po -n $ns -o name 2>/dev/null | head -1) -n $ns 2>/dev/null | grep -i "error" | tail -5; done
```
