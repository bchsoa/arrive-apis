# External Application Access Requirements

This document tracks all external (internet) applications that the Arrive platform needs outbound access to from EKS clusters.

> **Important**: Our network architecture routes all outbound internet traffic through Palo Alto firewalls in the hub account. Applications must be whitelisted by the Cloud/Networking team (Steve, Nathan) before they will work.

## Network Architecture

```
EKS Pods → App Subnets → Transit Gateway → Hub Account → Palo Alto Firewall → NAT Gateway → Internet
```

- **AWS Services**: Use VPC endpoints (bypass firewall) 
- **External APIs**: Must be whitelisted in Palo Alto application allow list

## Source Subnets (App Subnets per Environment)

| Environment | Subnets |
|-------------|---------|
| **Sandbox** | 10.237.21.0/24, 10.237.22.0/24, 10.237.23.0/24 |
| **Dev**     | 10.237.119.0/24, 10.237.120.0/24, 10.237.121.0/24 |
| **Test**    | 10.237.103.0/24, 10.237.104.0/24, 10.237.105.0/24 |
| **Stage**   | 10.237.87.0/24, 10.237.88.0/24, 10.237.89.0/24 |
| **Prod**    | 10.237.71.0/24, 10.237.72.0/24, 10.237.73.0/24 |

### Verify Subnets via AWS CLI

> **Warning**: Don't filter by `*app*` name - some VPCs have "CDP-app" subnets that are NOT where EKS runs!
> Use subnet IDs from Terraform or check EKS node subnets directly.

```bash
# Verify by looking up specific subnet IDs from Terraform or aws cli:

# Sandbox (app subnets)
export AWS_PROFILE=sandbox-admin && aws ec2 describe-subnets \
  --subnet-ids subnet-0b4ae5b2eadf545be subnet-032a06c5f79f0c0b7 subnet-07afed4d14fbbeb45 \
  --query "Subnets[*].[Tags[?Key=='Name'].Value|[0],CidrBlock]" --output table

# Dev (app subnets)  
export AWS_PROFILE=dev-admin && aws ec2 describe-subnets \
  --subnet-ids subnet-0af024aae4e186137 subnet-01da9407d04e86388 subnet-08ca07e91984019ef \
  --query "Subnets[*].[Tags[?Key=='Name'].Value|[0],CidrBlock]" --output table

# Test (app subnets)
export AWS_PROFILE=test-admin && aws ec2 describe-subnets \
  --subnet-ids subnet-05e8b3be2df3cda0f subnet-059505af6a773a2b6 subnet-0d99bcbb6e2fb1da4 \
  --query "Subnets[*].[Tags[?Key=='Name'].Value|[0],CidrBlock]" --output table

# Stage (app subnets)
export AWS_PROFILE=stage-admin && aws ec2 describe-subnets \
  --subnet-ids subnet-0a401ab14439c8c7a subnet-0c9b4e3edafa43290 subnet-082855cffe1558f4b \
  --query "Subnets[*].[Tags[?Key=='Name'].Value|[0],CidrBlock]" --output table

# Prod (lamda-private subnets - where EKS runs)
export AWS_PROFILE=prod-admin && aws ec2 describe-subnets \
  --subnet-ids subnet-0bce505f762e4d074 subnet-0d41fa6e3372627e4 subnet-015a01f4c38593610 \
  --query "Subnets[*].[Tags[?Key=='Name'].Value|[0],CidrBlock]" --output table
```

### Alternative: Check where EKS nodes actually run

```bash
# Get subnet IDs from EKS node instances
export AWS_PROFILE=prod-admin && aws ec2 describe-instances \
  --filters "Name=tag:eks:cluster-name,Values=sscawse1pae-eks-1" \
  --query "Reservations[*].Instances[*].[SubnetId,PrivateIpAddress]" --output table
```

---

## Whitelisted Applications

### 1. DocuSign (Document Signing)
**Status**:  Whitelisted (Jan 2026)

| Environment | Endpoints | Port |
|-------------|-----------|------|
| Dev | demo.docusign.net | 443 |
| Test/Stage | account-d.docusign.com, apps-d.docusign.com | 443 |
| Prod | na4.docusign.net, account.docusign.com | 443 |

**Used by**: `hsoa-microservice-documents`

---

### 2. SendGrid (Email Service)
**Status**:  Whitelisted (Jan 2026)

| Endpoint | Port |
|----------|------|
| api.sendgrid.com | 443 |

**Used by**: `hsoa-microservice-messaging`

---

### 3. Twilio (SMS Service)
**Status**:  Whitelisted (Jan 2026)

| Endpoint | Port |
|----------|------|
| api.twilio.com | 443 |

**Used by**: `hsoa-microservice-messaging`

---

### 4. GitHub (Actions Runners & Container Registry)
**Status**: ❌ **NEEDS WHITELIST** (Blocking ARC runners)

| Endpoint | Port | Purpose |
|----------|------|---------|
| api.github.com | 443 | GitHub API (runner registration, job dispatch) |
| github.com | 443 | Repository access |
| ghcr.io | 443 | GitHub Container Registry (runner images) |
| *.actions.githubusercontent.com | 443 | Actions service communication |
| codeload.github.com | 443 | Repository downloads |
| objects.githubusercontent.com | 443 | Release artifacts |

**Used by**: `arc-controller`, `arc-runners` (GitHub Actions self-hosted runners)

**Reference**: https://docs.github.com/en/actions/hosting-your-own-runners/managing-self-hosted-runners/about-self-hosted-runners#communication-between-self-hosted-runners-and-github

---

### 5. PostHog (Analytics) - Future
**Status**: May need whitelist

| Endpoint | Port |
|----------|------|
| app.posthog.com | 443 |
| us.posthog.com | 443 |

**Used by**: `arrive-apps` (mobile/web analytics)

---

## How to Request Whitelist

1. Identify the application and endpoints needed
2. Message Steve or Nathan in the Cloud/Networking/DevOps Teams chat
3. Provide:
   - Application name and endpoints (with ports)
   - Source subnets (from table above)
   - Brief description of what the service does
4. Wait for confirmation (~10-30 minutes for changes to propagate)

### Template Message:
```
Hi Team, we need the following application whitelisted for outbound 443:

APPLICATION: [Name]
ENDPOINTS: [list endpoints]
PORT: 443

SOURCE SUBNETS:
- Sandbox: 10.237.21.0/24, 10.237.22.0/24, 10.237.23.0/24
- Dev: 10.237.119.0/24, 10.237.120.0/24, 10.237.121.0/24
- Test: 10.237.103.0/24, 10.237.104.0/24, 10.237.105.0/24  
- Stage: 10.237.87.0/24, 10.237.88.0/24, 10.237.89.0/24
- Prod: 10.237.71.0/24, 10.237.72.0/24, 10.237.73.0/24

PURPOSE: [Brief description]

Thank you!
```

---

## Troubleshooting

### Test connectivity from a pod:
```bash
# Get pod IP (for firewall team)
kubectl exec -it <pod-name> -n <namespace> -- wget -qO- https://ifconfig.me/ip

# Test endpoint
kubectl exec -it <pod-name> -n <namespace> -- wget --spider https://api.github.com

# Common error when blocked:
# ssl_client: SSL_connect
# Connection reset by peer
```

### Contact
- **Steve** - Barracuda / Palo Alto firewall changes
- **Nathan** - Barracuda / Palo Alto firewall changes
