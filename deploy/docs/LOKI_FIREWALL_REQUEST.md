# Loki Logging Firewall Request

> **Request Type**: Internal VPC-to-VPC traffic (NOT internet egress)
> **Priority**: High - Prod logs not reaching Grafana

## Summary

We have centralized Loki logging in **Sandbox** where all ARRIVE microservices push logs. Dev/Test/Stage are working, but **Prod cannot reach the Loki endpoint** due to missing firewall rules.

## Network Path

```
Prod EKS Pods → Prod VPC → Transit Gateway → Sandbox VPC → Loki NLB (port 3100)
```

This is **internal traffic** routed through TGW, NOT internet traffic.

## Firewall Rule Request

| Field | Value |
|-------|-------|
| **Direction** | Prod VPC → Sandbox VPC |
| **Protocol** | TCP |
| **Port** | 3100 |
| **Source** | Prod app subnets (see below) |
| **Destination** | Sandbox app subnets (Loki NLB) |

### Source CIDRs (Prod EKS app subnets)

```
10.237.71.0/24
10.237.72.0/24
10.237.73.0/24
```

VPC: `vpc-083f20947d85afd07` (sscawse1pae-vpc-1)
VPC CIDR: `10.237.64.0/20`

### Destination CIDRs (Sandbox - Loki NLB)

```
10.237.21.0/24
10.237.22.0/24
10.237.23.0/24
```

Loki NLB DNS: `k8s-monitori-lokinlb-ad4df58bcd-bb9fceac231121d3.elb.us-east-1.amazonaws.com`
Loki NLB IP (resolved): `10.237.23.253`

---

## Proof of Issue

### Working: Test → Sandbox (Loki)

```bash
# Switch to test
export AWS_PROFILE=test-admin
aws eks update-kubeconfig --name sscawse1tae-eks-1 --region us-east-1

# Test connectivity - returns 401 (connected, auth required)
kubectl exec -n arrive-apis $(kubectl get pods -n arrive-apis -o jsonpath='{.items[0].metadata.name}') \
  -- wget -q -O - --timeout=5 http://k8s-monitori-lokinlb-ad4df58bcd-bb9fceac231121d3.elb.us-east-1.amazonaws.com:3100/ready

# Expected output: "wget: server returned error: HTTP/1.1 401 Unauthorized"
# This means TCP connection SUCCEEDED (401 = HTTP response received)
```

### NOT Working: Prod → Sandbox (Loki)

```bash
# Switch to prod
export AWS_PROFILE=prod-admin
aws eks update-kubeconfig --name sscawse1pae-eks-1 --region us-east-1

# Test connectivity - times out
kubectl exec -n arrive-apis $(kubectl get pods -n arrive-apis -o jsonpath='{.items[0].metadata.name}') \
  -- wget -q -O - --timeout=5 http://k8s-monitori-lokinlb-ad4df58bcd-bb9fceac231121d3.elb.us-east-1.amazonaws.com:3100/ready

# Expected output: "wget: download timed out"
# This means TCP connection FAILED (no route / blocked by firewall)
```

### Check Loki connection errors in prod pod logs

```bash
export AWS_PROFILE=prod-admin
aws eks update-kubeconfig --name sscawse1pae-eks-1 --region us-east-1

kubectl logs -n arrive-apis -l app=arrive-api --tail=50 | grep -i loki

# Expected output showing connection timeouts:
# Loki connection error: Error: connect ETIMEDOUT 10.237.23.253:3100
```

---

## Already Configured (Working Environments)

These environments already have firewall rules and are sending logs successfully:

| Environment | Source Subnets | Status |
|-------------|----------------|--------|
| Dev | 10.237.119.0/24, 10.237.120.0/24, 10.237.121.0/24 | ✅ Working |
| Test | 10.237.103.0/24, 10.237.104.0/24, 10.237.105.0/24 | ✅ Working |
| Stage | 10.237.87.0/24, 10.237.88.0/24, 10.237.89.0/24 | ✅ Working |
| Sandbox | 10.237.21.0/24, 10.237.22.0/24, 10.237.23.0/24 | ✅ Working (local) |
| **Prod** | 10.237.71.0/24, 10.237.72.0/24, 10.237.73.0/24 | ❌ **BLOCKED** |

---

## Chat Message Template

```
Hi Team, we need a firewall rule for internal VPC-to-VPC traffic:

TRAFFIC TYPE: Internal (Prod VPC → Sandbox VPC via Transit Gateway)
PORT: 3100/TCP
PURPOSE: Loki log aggregation (prod microservices → centralized Loki in sandbox)

SOURCE (Prod app subnets):
- 10.237.71.0/24
- 10.237.72.0/24
- 10.237.73.0/24

DESTINATION (Sandbox - Loki NLB):
- 10.237.21.0/24
- 10.237.22.0/24
- 10.237.23.0/24

Dev/Test/Stage are already working. Only Prod is blocked.

I can demo the issue live if needed - Test pods connect successfully while Prod pods timeout.

Thank you!
```

---

## Contact

- **Andrew Clapham** - TGW routing (confirmed routes are in place)
- **Steve / Nathan** - Palo Alto firewall rules

