# Palo Alto Firewall Request: PostgreSQL TLS Connection Issue

**Date**: January 22, 2026  
**Priority**: HIGH - Production Outage  
**Requested By**: App Engineering Team  

---

## Summary

New PostgreSQL (port 5432) TLS connections from EKS pods to RDS Aurora are being blocked/dropped by the Palo Alto firewall. Existing connections continue to work, but any new connection attempt times out after 60 seconds.

## Evidence

### 1. Intermittent Connection Failures Through Palo Alto

**10-connection test from Prod pods:**
```bash
$ for i in $(seq 1 10); do kubectl exec deploy/brokerage -n brokerage -- node -e "pg connect test"; done
Test 1: OK
Test 2: OK
Test 3: FAIL (timeout)
Test 4: FAIL (timeout)
Test 5: OK
Test 6: OK
Test 7: OK
Test 8: FAIL (timeout)
Test 9: OK
Test 10: OK
```

**Results:**
| Environment | Success Rate | Failure Rate |
|-------------|--------------|--------------|
| **Prod** | 70% (7/10) | **30% failures** |
| **Stage** | 80% (8/10) | **20% failures** |

**TCP port opens but TLS handshake intermittently fails:**
```bash
# TCP succeeds
$ nc -zv 10.237.76.216 5432 -w 5
10.237.76.216 (10.237.76.216:5432) open  ✓

# TLS fails after Palo timeout
FAILED after 60026 ms: Client network socket disconnected before secure TLS connection was established
```

### 2. Traffic Path Confirmed Through GWLBE → Palo Alto

Pod subnet → GWLBE → Palo Alto → GWLBE → DB subnet

| Route Table | Destination | Target |
|-------------|-------------|--------|
| `sscawse1pae-lamda-private-rt-f` | `10.237.76.0/24` (DB) | `vpce-06b698afb3f1b0587` (GWLBE) |
| `sscawse1pae-lamda-private-rt-c` | `10.237.76.0/24` (DB) | `vpce-0d0653d0f3a9ab11b` (GWLBE) |
| `sscawse1pae-db-f-NEW` | `10.237.71.0/24` (Pod) | `vpce-06b698afb3f1b0587` (GWLBE) |

All GWLBE endpoints point to same Palo Alto service: `vpce-svc-0b0f505b63d032b10`

### 3. CloudWatch RDS Metrics Comparison

| Environment | Database Connections | Pod Age | Status |
|-------------|---------------------|---------|--------|
| **Prod** | **0 connections** | Created TODAY (Jan 22, 21:31 UTC) | BROKEN |
| **Stage** | 4-7 connections | Created Jan 20 (2 days ago) | Working (old connections) |

**Prod RDS shows ZERO database connections despite multiple healthy pods trying to connect.**

### 4. Same Issue Affects Stage (New Connections Only)

```bash
# Stage - existing connections work (RDS shows 4-7 connections)
# Stage - NEW connection test also fails:
$ kubectl exec -it deploy/brokerage -n brokerage -- node -e "..."
FAILED after 60026 ms: Client network socket disconnected before secure TLS connection was established
```

Stage works ONLY because pods haven't been restarted since Jan 20 - they're using existing connection pools.

### 5. 60-Second Timeout Matches Palo Alto "Discard Default" Setting

Steve Mallak provided Palo Alto session timeout settings:

| Setting | Value | Relevance |
|---------|-------|-----------|
| **Discard Default (sec)** | **60** | ← Matches our timeout exactly |
| TCP handshake (sec) | 10 | TLS negotiation may exceed this |
| TCP init (sec) | 5 | Initial connection phase |
| TCP (sec) | 3600 | Established connection timeout |

The PostgreSQL TLS handshake is being classified incorrectly or not recognized as "TCP" traffic, causing it to hit the **60-second Discard Default** instead of the 3600-second TCP timeout.

---

## Network Details

### Source (EKS Pod Subnets)
| Subnet Name | CIDR | AZ |
|-------------|------|-----|
| `sscawse1pae-lamda-private-1c` | `10.237.71.0/24` | us-east-1c |
| `sscawse1pae-lamda-private-1a` | `10.237.72.0/24` | us-east-1a |
| `sscawse1pae-lamda-private-1f` | `10.237.73.0/24` | us-east-1f |

### Destination (RDS DB Subnets)
| Subnet Name | CIDR | AZ |
|-------------|------|-----|
| `sscawse1pae-db-1c` | `10.237.74.0/24` | us-east-1c |
| `sscawse1pae-db-1a` | `10.237.75.0/24` | us-east-1a |
| `sscawse1pae-db-1f` | `10.237.76.0/24` | us-east-1f |

### RDS Endpoints
- **Cluster Endpoint**: `sscawse1pae-rds-1.cluster-cqlksa20y9n5.us-east-1.rds.amazonaws.com`
- **Writer Instance**: `sscawse1pae-rds-1-writer.cqlksa20y9n5.us-east-1.rds.amazonaws.com` (us-east-1c)
- **Reader Instance**: `sscawse1pae-rds-1-reader.cqlksa20y9n5.us-east-1.rds.amazonaws.com` (us-east-1f)

---

## Request

Please create/verify firewall rules to **allow PostgreSQL traffic (TCP port 5432)** with TLS/SSL between:

| Direction | Source | Destination | Port | Protocol |
|-----------|--------|-------------|------|----------|
| Outbound | `10.237.71.0/24`, `10.237.72.0/24`, `10.237.73.0/24` | `10.237.74.0/24`, `10.237.75.0/24`, `10.237.76.0/24` | 5432 | TCP (PostgreSQL/TLS) |
| Return | `10.237.74.0/24`, `10.237.75.0/24`, `10.237.76.0/24` | `10.237.71.0/24`, `10.237.72.0/24`, `10.237.73.0/24` | Ephemeral | TCP |

**Application**: PostgreSQL with SSL/TLS encryption  
**VPC**: `vpc-083f20947d85afd07` (sscawse1pae-vpc-1) - Production  
**Also affects**: `vpc-086d494be47f10a9e` (sscawse1gae-vpc-1) - Stage  

---

## Timeline

- **Dec 8-9, 2025**: GWLBE endpoints created in prod/stage VPCs
- **Jan 20, 2026**: Stage pods deployed (still running with existing connections)
- **Jan 22, 2026 21:31 UTC**: Prod pods redeployed, cannot establish new connections
- **Jan 22, 2026 22:00 UTC**: Production outage reported (504 Gateway Timeouts)
- **Jan 23, 2026**: Steve Mallak identified FW01 routing issue (aged-out sessions vs tcp-fins on other FWs)
- **Jan 23, 2026**: Steve disabled FW01 trust interface - GWLB routes traffic to FW02/FW03 only
- **Jan 23, 2026**: DB connectivity tests pass 100% in all environments after FW01 disabled
- **Jan 27, 2026**: Meeting scheduled with AWS engineer to test FW01 re-enablement

---

## Resolution (Temporary)

### Root Cause Identified: FW01 Routing Issue

Steve Mallak performed firewall log review and found:

| Firewall | Session End Type | Status |
|----------|-----------------|--------|
| **FW01** | `aged-out` | **PROBLEM** - sessions timing out |
| FW02 | `tcp-fin` | OK - normal connection termination |
| FW03 | `tcp-fin` | OK - normal connection termination |

**Action Taken**: Steve disabled FW01's trust interface so GWLB sees it as unhealthy and routes traffic to FW02/FW03 only.

**Result**: DB connectivity tests now pass **100%** in all environments.

### AWS Ticket Opened

Andrew Clapham opened AWS support ticket to investigate FW01 routing issue. Key findings:
- TGW Appliance Mode is enabled in inspection VPC (confirmed)
- GWLBE routes reviewed by Andrew - all look correct
- AWS engineer reviewing flowlogs - no issues found from source perspective
- FW01 specifically showing aged-out sessions to destination subnet

### Next Steps

1. **Jan 27, 2026 (Tomorrow)**: Meeting with AWS engineer (9am-4pm EST window)
   - Re-enable FW01 with AWS engineer on call
   - App team (Yev) to generate test traffic
   - Monitor for failures
2. Determine root cause of FW01 routing issue
3. Permanent fix TBD based on AWS findings

---

## Temporary Workaround (If Firewall Rule Delayed)

Option: Modify route tables to use `local` instead of GWLBE for internal DB traffic (bypasses Palo Alto for pod↔RDS communication only).

**This requires network team approval.**

---

## Contact

App Engineering Team  
AWS Account: `445544362171` (Prod), `827996439218` (Stage)
