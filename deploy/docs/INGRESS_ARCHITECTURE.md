# Arrive Ingress Architecture

> **Last Updated**: January 2026  
> **Diagram**: See [Arrive Ingress Architecture (SharePoint)](https://hsoa.sharepoint.com/:b:/r/sites/AWSArchitecture/Shared%20Documents/HSOA%20AWS%20Environment/Architecture%20Items/Arrive%20Ingress%20Architecture%201-2026.pdf?csf=1&web=1&e=BAPKup) for visual reference

This document explains how external traffic reaches the Arrive APIs across all environments.

---

## Overview

Traffic flow varies by environment based on security requirements:

| Environment | Path | Reason |
|-------------|------|--------|
| **Prod** | Barracuda WAF → Ingress VPC → Palo Alto → TGW → Spoke NLB → K8s ALB → Pods | No IGW in prod VPC, highest security |
| **Stage** | Barracuda WAF → Ingress VPC → Palo Alto → TGW → Spoke NLB → K8s ALB → Pods | WAF/IDS protection |
| **Test** | CloudFront (+ AWS WAF) → K8s ALB → Pods | Switched Feb 2026 from Barracuda for testing |
| **Dev** | CloudFront → K8s ALB → Pods | Direct (no Barracuda), for rapid iteration |
| **Sandbox** | Direct ALB (*.sandbox.arrivehome.net) → Pods | Direct public ALB for PR testing |

> **Note (Feb 2026):** Test environment was switched from Barracuda WAF to CloudFront with AWS WAF v2. The CloudFront distributions are:
> - `api.test.arrivehome.net` → `deyg84wgzkyb4.cloudfront.net` (E1VO3NV898GUZS)
> - `agent.test.arrivehome.net` → `d3lylzjrphr7l.cloudfront.net` (EZXBQFX3S9M3I)
> - `app.test.arrivehome.net` → `d1tjtdhr0u398d.cloudfront.net` (ERGRO5F7C7TK1)
>
> AWS WAF is configured with "Barracuda" web ACL containing AWS managed rules in Count mode.

---

## Architecture Diagram (ASCII)

### Prod/Test/Stage Path (via Barracuda WAF)

```
   Internet
      │
      │  api.arrivehome.net (CNAME → app116171.prod.cudawaas.com)
      │  api.test.arrivehome.net
      │  api.stage.arrivehome.net
      ▼
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                        BARRACUDA WAF-as-a-Service (External)                            │
│                                                                                         │
│   - OWASP protection                                                                    │
│   - DDOS mitigation                                                                     │
│   - Bot/API Security                                                                    │
│   - Hosted at cudawaas.com (not in AWS)                                                 │
└─────────────────────────────────────────────────────────────────────────────────────────┘
      │
      │  PrivateLink connection to Ingress VPC
      ▼
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                           INGRESS VPC (Cloud Team)                                      │
│                                                                                         │
│   ┌─────────────────┐                                                                   │
│   │  NLB (Ingress)  │  Receives traffic from Barracuda via PrivateLink                  │
│   │  Public Subnets │                                                                   │
│   └────────┬────────┘                                                                   │
│            │                                                                            │
└────────────│────────────────────────────────────────────────────────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                           PALO ALTO VPC (IDS/IPS Inspection)                            │
│                                                                                         │
│   ┌─────────────────┐      ┌─────────────────┐                                          │
│   │  Gateway Load   │      │   Palo Alto     │                                          │
│   │    Balancer     │─────▶│   Firewalls     │  Traffic inspection                      │
│   │                 │      │   (FW01-03)     │                                          │
│   └─────────────────┘      └────────┬────────┘                                          │
│                                     │                                                   │
└─────────────────────────────────────│───────────────────────────────────────────────────┘
                                      │
                                      │  Transit Gateway
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                        SPOKE ACCOUNT VPC (Test/Stage/Prod)                              │
│                                                                                         │
│   ┌─────────────────┐      ┌─────────────────┐      ┌─────────────────┐                 │
│   │  NLB (Ingress)  │      │    K8s ALB      │      │      EKS        │                 │
│   │  Static IPs     │─────▶│   (Internal)    │─────▶│     Pods        │                 │
│   │                 │      │  Host routing   │      │   arrive-api    │                 │
│   └─────────────────┘      └─────────────────┘      └─────────────────┘                 │
│                                                                                         │
└─────────────────────────────────────────────────────────────────────────────────────────┘
```

### Dev Path (via CloudFront - No Barracuda)

```
   Internet
      │
      │  api-new.dev.arrivehome.net
      │  api.dev.arrivehome.net (legacy)
      ▼
  ┌────────┐         CNAME
  │ Azure  │──────────────────────▶ dcapg11isqg6i.cloudfront.net (api-new.dev)
  │  DNS   │                        d1twtxcjgbx1ek.cloudfront.net (api.dev - legacy)
  └────────┘
                                           │
                                           │ Origin: internal-k8s-arrivedev-be8870ff96-xxx.elb.amazonaws.com
                                           ▼
                                    ┌─────────────────────────────────────────────────────────────────┐
                                    │                       DEV VPC                                   │
                                    │                                                                 │
                                    │   ┌─────────────┐                           ┌─────────────┐     │
                                    │   │  K8s ALB    │──────────────────────────▶│    EKS      │     │
                                    │   │  (Internal) │                           │    Pods     │     │
                                    │   │             │                           │             │     │
                                    │   │ Host-based  │                           │ arrive-api  │     │
                                    │   │  routing    │                           │             │     │
                                    │   └─────────────┘                           └─────────────┘     │
                                    │                                                                 │
                                    └─────────────────────────────────────────────────────────────────┘
```

### Sandbox Path (Direct Public ALB)

```
   Internet
      │
      │  *.sandbox.arrivehome.net
      │  (api-bld-357-fix-version-number.sandbox.arrivehome.net)
      ▼
  ┌────────┐         CNAME
  │ Azure  │──────────────────────▶ k8s-arrivesandbox-9a65270053-xxx.elb.amazonaws.com
  │  DNS   │
  └────────┘
                                           │
                                           │ Direct to public ALB
                                           ▼
                                    ┌─────────────────────────────────────────────────────────────────┐
                                    │                     SANDBOX VPC                                 │
                                    │                                                                 │
                                    │   ┌─────────────┐                           ┌─────────────┐     │
                                    │   │  K8s ALB    │──────────────────────────▶│    EKS      │     │
                                    │   │  (Public)   │                           │    Pods     │     │
                                    │   │             │                           │             │     │
                                    │   │ Host-based  │                           │ arrive-api  │     │
                                    │   │  routing    │                           │ (+ PR pods) │     │
                                    │   └─────────────┘                           └─────────────┘     │
                                    │                                                                 │
                                    └─────────────────────────────────────────────────────────────────┘
```

---

## Pod-to-RDS Traffic Flow (via Palo Alto GWLB)

In Prod/Test/Stage, **all traffic between EKS pods and RDS** is inspected by Palo Alto firewalls via Gateway Load Balancer (GWLB). This is a security requirement for IDS/IPS inspection.

> **Note on subnet naming**: The `lamda-private` subnets are where **EKS pods run** (not Lambda functions). This is historical naming from when Andrew helped Justin with Lambda in the CDP VPC (`sscawse1pae-CDP-vpc-2`). Future plan is to rename to `kubernetes-private` or `k8s-private` for clarity.

### Architecture

```
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                              SPOKE VPC (e.g., PROD vpc-083f20947d85afd07)               │
│                                                                                         │
│   "Lambda-Private" Subnets (EKS Pods)            DB Subnets (RDS)                       │
│   ┌─────────────────────────────────┐            ┌─────────────────────────────────┐    │
│   │  sscawse1pae-lamda-private-1a   │            │  sscawse1pae-db-1a              │    │
│   │  10.237.72.0/24                 │            │  10.237.75.0/24                 │    │
│   │                                 │            │                                 │    │
│   │  sscawse1pae-lamda-private-1c   │            │  sscawse1pae-db-1c              │    │
│   │  10.237.71.0/24                 │            │  10.237.74.0/24                 │    │
│   │                                 │            │                                 │    │
│   │  sscawse1pae-lamda-private-1f   │            │  sscawse1pae-db-1f              │    │
│   │  10.237.73.0/24                 │            │  10.237.76.0/24                 │    │
│   └───────────────┬─────────────────┘            └─────────────────┬───────────────┘    │
│                   │                                                │                    │
│                   │  Route: 10.237.74-76.0/24                      │  Route: 10.237.71- │
│                   │         → vpce-* (GWLBE)                       │  73.0/24 → GWLBE   │
│                   ▼                                                ▼                    │
│   ┌─────────────────────────────────────────────────────────────────────────────────┐   │
│   │                    GWLB Endpoints (per AZ)                                      │   │
│   │                                                                                 │   │
│   │   vpce-03112544bf1bc07cc (1a)                                                   │   │
│   │   vpce-0d0653d0f3a9ab11b (1c)                                                   │   │
│   │   vpce-06b698afb3f1b0587 (1f)                                                   │   │
│   └─────────────────────────────────────┬───────────────────────────────────────────┘   │
│                                         │                                               │
└─────────────────────────────────────────│───────────────────────────────────────────────┘
                                          │
                                          │ GENEVE encapsulation
                                          ▼
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                           PALO ALTO VPC (Firewall Inspection)                           │
│                                                                                         │
│   ┌─────────────────┐      ┌─────────────────┐      ┌─────────────────┐                 │
│   │      FW01       │      │      FW02       │      │      FW03       │                 │
│   │   (disabled)    │      │    (active)     │      │    (active)     │                 │
│   └─────────────────┘      └─────────────────┘      └─────────────────┘                 │
│                                                                                         │
│   GWLB distributes traffic round-robin with flow affinity                               │
│   Each new TCP connection (pod→RDS) picks a firewall                                    │
│                                                                                         │
└─────────────────────────────────────────────────────────────────────────────────────────┘
```

### Traffic Flow

1. **Pod initiates DB connection** (e.g., `auth` pod → RDS on port 5432)
2. **Route table lookup**: Lambda-private RT has `10.237.74.0/24 → vpce-0d0653d0f3a9ab11b`
3. **GWLBE encapsulates** packet in GENEVE and sends to GWLB
4. **GWLB selects firewall** (FW02 or FW03) using 5-tuple hash with flow affinity
5. **Palo Alto inspects** traffic (IDS/IPS, SSL inspection for port 5432)
6. **Firewall returns** packet to GWLB → GWLBE → RDS
7. **RDS responds** via same path (DB RT has `10.237.71-73.0/24 → GWLBE`)
8. **Symmetric routing**: Return traffic goes through same firewall (flow affinity)

### Route Tables (Prod Example)

**Lambda-Private Route Table** (`sscawse1pae-lamda-private-rt-a`):
| Destination | Target | Purpose |
|-------------|--------|---------|
| 10.237.74.0/24 | vpce-0d0653d0f3a9ab11b | DB subnet 1c → GWLBE |
| 10.237.75.0/24 | vpce-03112544bf1bc07cc | DB subnet 1a → GWLBE |
| 10.237.76.0/24 | vpce-06b698afb3f1b0587 | DB subnet 1f → GWLBE |
| 10.237.64.0/20 | local | VPC local traffic |
| 0.0.0.0/0 | tgw-00c687941be85438b | Default to TGW |

**DB Route Table** (`sscawse1pae-db-a-NEW`):
| Destination | Target | Purpose |
|-------------|--------|---------|
| 10.237.71.0/24 | vpce-03112544bf1bc07cc | Pod subnet 1c → GWLBE |
| 10.237.72.0/24 | vpce-03112544bf1bc07cc | Pod subnet 1a → GWLBE |
| 10.237.73.0/24 | vpce-03112544bf1bc07cc | Pod subnet 1f → GWLBE |
| 10.237.64.0/20 | local | VPC local traffic |
| 0.0.0.0/0 | tgw-00c687941be85438b | Default to TGW |

### Known Issues

**FW01 Disabled (Jan 2026)**: FW01 was causing connection failures where the 3-way TCP handshake would never complete ("incomplete application" in Palo logs). Traffic would arrive at FW01, policy allowed it, but the return path failed. This caused ~33% of new DB connections to timeout (6 seconds) when GWLB selected FW01.

Symptoms observed:
- Intermittent 503/504 errors on web apps
- DB connection timeouts (6000ms) in pod logs
- ~1/3 of connection tests failing

Current status:
- FW01 marked unhealthy in GWLB target group (disabled)
- FW04 connected to Panorama (`SSCAWSe1Pnet-LB-FW4`, 10.237.204.10), pending policy push
- FW04 activation requires daily change call approval (1:15pm) - planned for early next week
- FW02 and FW03 handling all traffic currently

See `PALO_ALTO_FIREWALL_REQUEST.md` and `DB_CONNECTIVITY_TEST_COMMANDS.md` for troubleshooting details.

### Testing DB Connectivity

```bash
# Switch to prod and run 10 connection tests

for i in {1..10}; do
  echo -n "Test $i: "
  kubectl exec deploy/brokerage -n brokerage -- timeout 8 node -e "
    const { Client } = require('pg');
    const start = Date.now();
    const client = new Client({
      host: process.env.DATABASE_HOST,
      port: process.env.DATABASE_PORT,
      user: process.env.DATABASE_USER,
      password: process.env.DATABASE_PASSWORD,
      database: process.env.DATABASE_NAME,
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 6000
    });
    client.connect()
      .then(() => { console.log('OK', Date.now() - start, 'ms'); client.end(); })
      .catch(e => { console.log('FAIL', Date.now() - start, 'ms'); client.end(); });
  " 2>&1 | tail -1
done
```

Expected (with FW01 disabled): All 10 tests pass in 50-150ms.

---

## NLB-ALB Sandwich Pattern (Prod/Test/Stage)

### Why This Pattern?

The Ingress Account needs to send traffic to our spoke account VPCs, but:
1. **ALB doesn't have static IPs** - Ingress firewall rules need static IPs
2. **ALB provides host-based routing** - We need this for K8s ingress
3. **NLB provides static IPs** - Perfect for firewall/PrivateLink

**Solution**: NLB (static IPs) → ALB (host routing) → Pods

### How It Works

```
┌──────────────────────────────────────────────────────────────────────────┐
│                           SPOKE VPC (e.g., PROD)                         │
│                                                                          │
│  ┌─────────────────────────────┐       ┌─────────────────────────────┐   │
│  │         NLB                 │       │         ALB                 │   │
│  │  sscawse1pae-ingress-nlb-1  │       │  k8s-arriveprod-19837f6ed8  │   │
│  │                             │       │                             │   │
│  │  Type: Network              │       │  Type: Application          │   │
│  │  Scheme: Internal           │       │  Scheme: Internal           │   │
│  │                             │       │                             │   │
│  │  Listener: TCP:443          │       │  Listener: HTTPS:443        │   │
│  │  Target: ALB (port 443)     │       │                             │   │
│  │                             │       │  Rules:                     │   │
│  │  Health Check:              │       │  ┌─────────────────────┐    │   │
│  │    HTTPS /health            │       │  │ Priority 1:         │    │   │
│  │    Port: 443                │──────▶│  │ Host=api.arrive...  │    │   │
│  │    (NO Host header!)        │       │  │ → Target Group      │    │   │
│  │                             │       │  ├─────────────────────┤    │   │
│  │  Static IPs:                │       │  │ Priority 2:         │    │   │
│  │    (Provided to Andrew C    │       │  │ Path=/* (CATCH-ALL) │◀──────── Handles NLB health checks
│  │     for Ingress routing)    │       │  │ → Target Group      │    │   │
│  └─────────────────────────────┘       │  ├─────────────────────┤    │   │
│                                        │  │ Default: 404        │    │   │
│                                        │  └─────────────────────┘    │   │
│                                        │                             │   │
│                                        │  Target Group:              │   │
│                                        │    10.237.73.38:3000        │   │
│                                        │    10.237.73.225:3000       │   │
│                                        └─────────────────────────────┘   │
└──────────────────────────────────────────────────────────────────────────┘
```

### The Catch-All Rule

**Problem**: NLB health checks don't send Host headers

```
NLB → ALB: GET /health
         (no Host: api.arrivehome.net header)
```

**Without catch-all**:
1. ALB checks Priority 1: `Host=api.arrivehome.net` → NO MATCH
2. ALB returns **404** (default rule)
3. NLB marks ALB as **unhealthy**
4. **All traffic stops!**

**With catch-all (Priority 2)**:
1. ALB checks Priority 1: `Host=api.arrivehome.net` → no match
2. ALB checks Priority 2: `Path=/*` → **MATCH!**
3. Request forwarded to pods → **200 OK**
4. NLB marks ALB as **healthy**

### When to Disable Catch-All

| Scenario | enableCatchAll | Reason |
|----------|----------------|--------|
| Prod/Stage/Test/Dev | `true` | Single deployment, NLB health checks need it |
| Sandbox (main) | `true` | Primary deployment, handles ALB health checks |
| **PR branches** | `false` | Prevents routing conflicts in shared ALB |

In sandbox, multiple deployments share the same ALB group. If PR branches have catch-all enabled, they create competing rules that can intercept traffic meant for other deployments.

---

## DNS Records (Azure DNS - arrivehome.net)

All DNS for `arrivehome.net` is managed in Azure DNS. Currently 57 record sets.

### Barracuda WAF Records (9 total → app116171.prod.cudawaas.com)

| Record | Type | TTL | Value |
|--------|------|-----|-------|
| `api` | CNAME | 300 | `app116171.prod.cudawaas.com` |
| `app` | CNAME | 300 | `app116171.prod.cudawaas.com` |
| `agent` | CNAME | 300 | `app116171.prod.cudawaas.com` |
| `api.test` | CNAME | 300 | `app116171.prod.cudawaas.com` |
| `app.test` | CNAME | 300 | `app116171.prod.cudawaas.com` |
| `agent.test` | CNAME | 300 | `app116171.prod.cudawaas.com` |
| `api.stage` | CNAME | 300 | `app116171.prod.cudawaas.com` |
| `app.stage` | CNAME | 300 | `app116171.prod.cudawaas.com` |
| `agent.stage` | CNAME | 300 | `app116171.prod.cudawaas.com` |

### CloudFront Records (Dev + Auth)

| Record | Type | TTL | Value | Notes |
|--------|------|-----|-------|-------|
| `api-new.dev` | CNAME | 600 | `dcapg11isqg6i.cloudfront.net` | Terraform-managed |
| `api.dev` | CNAME | 600 | `d1twtxcjgbx1ek.cloudfront.net` | Legacy (click-ops) |
| `app.dev` | CNAME | 3600 | `d3nxeu0ixlizp.cloudfront.net` | Consumer app |
| `agent.dev` | CNAME | 600 | `d3hz62walrdbew.cloudfront.net` | Legacy |
| `agent-new.dev` | CNAME | 600 | `d3dygcdkyiw6p6.cloudfront.net` | Terraform-managed |
| `login` | CNAME | 300 | `d3nwdipfz5buzh.cloudfront.net` | Prod Cognito (used `login` to avoid conflict with sandbox `auth`) |
| `auth` | CNAME | 3600 | `d1ih3um8p519p2.cloudfront.net` | Sandbox Cognito |
| `authdev` | CNAME | 3600 | `d3lfnjrmhzfn52.cloudfront.net` | Dev Cognito |
| `authtest` | CNAME | 600 | `d3uulomlwx5j8g.cloudfront.net` | Test Cognito |
| `authstage` | CNAME | 300 | `d150iz46eewyq5.cloudfront.net` | Stage Cognito |

### Sandbox Path (Direct ALB)

| Record | Type | TTL | Value |
|--------|------|-----|-------|
| `*.sandbox` | CNAME | 3600 | `k8s-arrivesandbox-9a65270053-475021534.us-east-1.elb.amazonaws.com` |

---

## ACM Certificates

SSL certificates are managed in two places depending on the traffic path.

### Ingress Account Certificates (Andrew C)

For domains routing through Barracuda WAF → Ingress VPC → Palo Alto → Spoke VPC:

| Domains | Created By | Validated By |
|---------|------------|--------------|
| `api.arrivehome.net`, `app.arrivehome.net`, `agent.arrivehome.net` | Andrew (Ingress Account) | App Engineering (Azure DNS) |
| `api.test.arrivehome.net`, `agent.test.arrivehome.net` | Andrew (Ingress Account) | App Engineering (Azure DNS) |
| `api.stage.arrivehome.net`, `agent.stage.arrivehome.net` | Andrew (Ingress Account) | App Engineering (Azure DNS) |

**Process:**
1. Andrew creates ACM certificate in Ingress Account
2. ACM provides validation CNAME (e.g., `_abc123.api` → `_xyz789.acm-validations.aws`)
3. App Engineering adds validation record in Azure DNS
4. ACM validates and issues certificate

### Spoke Account Certificates (Terraform)

For domains routing directly to CloudFront or ALB in spoke accounts:

| Domains | Created By | Validated By |
|---------|------------|--------------|
| `*.dev.arrivehome.net` (CloudFront) | Terraform (`platform/acm`) | Terraform (Azure DNS) |
| `*.sandbox.arrivehome.net` (ALB) | Terraform (`platform/acm`) | Terraform (Azure DNS) |
| `auth*.arrivehome.net` (CloudFront) | Terraform (`platform/acm`) | Terraform (Azure DNS) |
| `login.arrivehome.net` (CloudFront) | Terraform (`platform/acm`) | Terraform (Azure DNS) |

**Terraform location:** `arrive-infrastructure/terraform/aws/environments/<env>/us-east-1/platform/acm/`

Validation records are created automatically by Terraform using the Azure DNS provider.

---

## Terraform Resources

Infrastructure code location: `arrive-infrastructure/terraform/aws/environments/<env>/us-east-1/`

### Notes

- **Prod API has no CloudFront** because prod VPC has no IGW (security requirement). Static apps from `arrive-apps` repo still use S3 + CloudFront.
- **Dev CloudFront** was partially created via AWS SA click-ops (`d1twtxcjgbx1ek`, `d3hz62walrdbew`), then formalized with Terraform (`api-new.dev`, `agent-new.dev`, `app.dev`)
- **Dev does NOT route through Barracuda** for faster iteration during development
- Key directories: `networking/nlb`, `networking/vpc`, `platform/cloudfront`, `platform/acm`

---

## ALB Ingress Controller

K8s ALBs are managed by the AWS Load Balancer Controller via Ingress resources.

### Key Helm Chart Files

```
deploy/charts/hsoa-appservice-arrive/
├── templates/
│   └── ingress.yaml      # Ingress resource with catch-all rule
└── values.yaml           # enableCatchAll flag
```

### Ingress Annotations

```yaml
annotations:
  kubernetes.io/ingress.class: alb
  alb.ingress.kubernetes.io/scheme: internal
  alb.ingress.kubernetes.io/group.name: arrive-prod    # Shared ALB per env
  alb.ingress.kubernetes.io/target-type: ip
  alb.ingress.kubernetes.io/healthcheck-path: /health
  alb.ingress.kubernetes.io/listen-ports: '[{"HTTPS": 443}]'
  alb.ingress.kubernetes.io/certificate-arn: <ACM cert ARN>
```

### enableCatchAll Flag

In `values.yaml`:
```yaml
ingress:
  enabled: true
  enableCatchAll: true  # Set to false for PR branches
```

In `ingress.yaml`:
```yaml
{{- if .Values.ingress.enableCatchAll }}
# Catch-all rule for health checks without Host header
- http:
    paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: {{ include "hsoa-appservice-arrive.fullname" . }}
            port:
              number: {{ .Values.service.port }}
{{- end }}
```

---

## NLB Static IPs (For Andrew C / Ingress Team)

To get NLB static IPs for firewall rules:

```bash
# Prod
nslookup sscawse1pae-ingress-nlb-1-16612c44e02f6322.elb.us-east-1.amazonaws.com

# Stage
nslookup sscawse1gae-ingress-nlb-1-xxx.elb.us-east-1.amazonaws.com

# Test
nslookup sscawse1tae-ingress-nlb-1-xxx.elb.us-east-1.amazonaws.com
```

These IPs are provided to Andrew C who configures the Ingress ALB to route traffic to our spoke VPCs.

---

## Troubleshooting

### Check ALB Rules

```bash
# List ingresses
kubectl get ingress -A

# Check specific ingress
kubectl get ingress arrive-api -n arrive-apis -o yaml
```

### Check ALB Listener Rules (AWS Console)

1. EC2 → Load Balancers → Select ALB
2. Listeners → View rules
3. Verify priority order and conditions

### Check NLB Health

```bash
aws elbv2 describe-target-health \
  --target-group-arn <nlb-target-group-arn>
```

### Test Internal Health Endpoint

```bash
# From inside a pod
kubectl exec -n arrive-apis deploy/arrive-api -- wget -qO- http://localhost:3000/health

# External (if accessible)
curl -s https://api.arrivehome.net/health | jq '.version'
```

---

## Contact

- **Andrew Clapham** - Ingress Account / ALB routing / TGW
- **Steve / Nathan** - Barracuda / Palo Alto firewall rules
- **App Engineering** - K8s ALB / Helm charts / arrive-apis

