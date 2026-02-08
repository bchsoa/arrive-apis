# Database Connectivity Test Commands

Use these commands to demonstrate the Palo Alto firewall issue to the networking team.

---

## 1. Set Environment Context

First, switch to the environment you want to test:

```bash
# DEV (Pod → local VPC routing → DB)
echo "=== Switching to DEV environment (Pod → local VPC routing → DB) ===" && export AWS_PROFILE=dev-admin && aws eks update-kubeconfig --name sscawse1VAE-eks-1 --region us-east-1
```

```bash
# STAGE (Pod → GWLBE → Palo Alto → GWLBE → DB)
echo "=== Switching to STAGE environment (Pod → GWLBE → Palo Alto → GWLBE → DB) ===" && export AWS_PROFILE=stage-admin && aws eks update-kubeconfig --name sscawse1gae-eks-1 --region us-east-1
```

```bash
# PROD (Pod → GWLBE → Palo Alto → GWLBE → DB)
echo "=== Switching to PROD environment (Pod → GWLBE → Palo Alto → GWLBE → DB) ===" && export AWS_PROFILE=prod-admin && aws eks update-kubeconfig --name sscawse1pae-eks-1 --region us-east-1
```

```bash
# TEST (Pod → GWLBE → Palo Alto → GWLBE → DB)
echo "=== Switching to TEST environment (Pod → GWLBE → Palo Alto → GWLBE → DB) ===" && export AWS_PROFILE=test-admin && aws eks update-kubeconfig --name sscawse1tae-eks-1 --region us-east-1
```

---

## 2. Test DB Connection (Single)

Tests one new PostgreSQL connection from a pod to RDS:

```bash
kubectl exec deploy/brokerage -n brokerage -- timeout 10 node -e "
const { Client } = require('pg');
const start = Date.now();
console.log('Testing DB connection...');
const client = new Client({
  host: process.env.DATABASE_HOST,
  port: process.env.DATABASE_PORT,
  user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  database: process.env.DATABASE_NAME,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 8000
});
client.connect()
  .then(() => client.query('SELECT 1'))
  .then(() => { console.log('SUCCESS in', Date.now() - start, 'ms'); client.end(); })
  .catch(e => { console.log('FAILED after', Date.now() - start, 'ms:', e.message); client.end(); });
"
```

**Expected results:**
- **DEV:** SUCCESS in ~100ms (always)
- **Stage/Prod/Test:** SUCCESS ~100ms OR FAILED after ~6000ms (intermittent)

---

## 3. Test DB Connection (10x Loop)

Runs 10 connection tests to show success/failure rate:

```bash
echo "=== Running 10 DB connection tests ===" && echo "Environment: $AWS_PROFILE"
for i in 1 2 3 4 5 6 7 8 9 10; do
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

**Expected results:**
- **DEV:** 10/10 OK (100%)
- **Stage/Prod/Test:** 4-8/10 OK (40-80% - varies)

---

## 4. Check Route Tables

Shows how traffic is routed from pod subnets to DB subnets:

### DEV (local routing):
```bash
export AWS_PROFILE=dev-admin
aws ec2 describe-route-tables \
  --filters "Name=tag:Name,Values=*lamda-private*" \
  --query 'RouteTables[0].Routes[?GatewayId!=`local`].[DestinationCidrBlock,GatewayId,VpcEndpointId]' \
  --output table | cat
```

### PROD (GWLBE routing through Palo Alto):
```bash
export AWS_PROFILE=prod-admin
aws ec2 describe-route-tables \
  --filters "Name=tag:Name,Values=*lamda-private*" \
  --query 'RouteTables[0].Routes[?VpcEndpointId!=null].[DestinationCidrBlock,VpcEndpointId]' \
  --output table | cat
```

**Expected results:**
- **DEV:** No routes to DB subnets (uses VPC local routing)
- **Prod/Stage/Test:** DB subnets (10.237.7x, 9x, 10x) route to `vpce-xxx` (GWLBE → Palo Alto)

---

## 5. Check RDS Connection Count

Shows persistent connections in CloudWatch:

```bash
# STAGE
export AWS_PROFILE=stage-admin
aws cloudwatch get-metric-statistics \
  --namespace AWS/RDS \
  --metric-name DatabaseConnections \
  --dimensions Name=DBClusterIdentifier,Value=sscawse1gae-rds-1 \
  --start-time $(date -u -v-30M +%Y-%m-%dT%H:%M:%SZ) \
  --end-time $(date -u +%Y-%m-%dT%H:%M:%SZ) \
  --period 300 \
  --statistics Average \
  --query 'Datapoints | sort_by(@, &Timestamp) | [-3:].[Timestamp,Average]' \
  --output table

# PROD
export AWS_PROFILE=prod-admin
aws cloudwatch get-metric-statistics \
  --namespace AWS/RDS \
  --metric-name DatabaseConnections \
  --dimensions Name=DBClusterIdentifier,Value=sscawse1pae-rds-1 \
  --start-time $(date -u -v-30M +%Y-%m-%dT%H:%M:%SZ) \
  --end-time $(date -u +%Y-%m-%dT%H:%M:%SZ) \
  --period 300 \
  --statistics Average \
  --query 'Datapoints | sort_by(@, &Timestamp) | [-3:].[Timestamp,Average]' \
  --output table
```

---

## 6. Check Pod Ages

Shows when pods were created (older pods may have established connections before firewall issues):

```bash
kubectl get pods -A -o custom-columns="NAMESPACE:.metadata.namespace,NAME:.metadata.name,CREATED:.metadata.creationTimestamp" | grep -E "brokerage|auth|documents|consumer|messaging|arrive-api"
```

---

## 7. Complete One-Liners for Screenshots

Copy-paste these to run environment switch + 10 connection tests in one command.

**Important:** The command uses two timeouts:
- `timeout 8` = kubectl kills process after 8 seconds (shows "exit code 143" if hit)
- `connectionTimeoutMillis: 6000` = Node.js gives up after 6 seconds (shows "FAIL 6000ms")

We use 6000ms so we see "FAIL" with timing instead of just "exit code 143".
If you see "exit code 143", the Palo Alto timeout is >8 seconds (usually 60s).

### DEV (should show 10/10 OK):
```bash
echo "=== DEV: Testing DB connections (Pod → local VPC routing → DB) ===" && export AWS_PROFILE=dev-admin && aws eks update-kubeconfig --name sscawse1VAE-eks-1 --region us-east-1 2>/dev/null && for i in 1 2 3 4 5 6 7 8 9 10; do echo -n "Test $i: "; kubectl exec deploy/brokerage -n brokerage -- timeout 8 node -e "const{Client}=require('pg');const s=Date.now();const c=new Client({host:process.env.DATABASE_HOST,port:process.env.DATABASE_PORT,user:process.env.DATABASE_USER,password:process.env.DATABASE_PASSWORD,database:process.env.DATABASE_NAME,ssl:{rejectUnauthorized:false},connectionTimeoutMillis:6000});c.connect().then(()=>{console.log('OK',Date.now()-s,'ms');c.end()}).catch(e=>{console.log('FAIL',Date.now()-s,'ms');c.end()})" 2>&1 | tail -1; done
```

### PROD (will show intermittent failures):
```bash
echo "=== PROD: Testing DB connections (Pod → GWLBE → Palo Alto → GWLBE → DB) ===" && export AWS_PROFILE=prod-admin && aws eks update-kubeconfig --name sscawse1pae-eks-1 --region us-east-1 2>/dev/null && for i in 1 2 3 4 5 6 7 8 9 10; do echo -n "Test $i: "; kubectl exec deploy/brokerage -n brokerage -- timeout 8 node -e "const{Client}=require('pg');const s=Date.now();const c=new Client({host:process.env.DATABASE_HOST,port:process.env.DATABASE_PORT,user:process.env.DATABASE_USER,password:process.env.DATABASE_PASSWORD,database:process.env.DATABASE_NAME,ssl:{rejectUnauthorized:false},connectionTimeoutMillis:6000});c.connect().then(()=>{console.log('OK',Date.now()-s,'ms');c.end()}).catch(e=>{console.log('FAIL',Date.now()-s,'ms');c.end()})" 2>&1 | tail -1; done
```

### TEST (will show intermittent failures):
```bash
echo "=== TEST: Testing DB connections (Pod → GWLBE → Palo Alto → GWLBE → DB) ===" && export AWS_PROFILE=test-admin && aws eks update-kubeconfig --name sscawse1tae-eks-1 --region us-east-1 2>/dev/null && for i in 1 2 3 4 5 6 7 8 9 10; do echo -n "Test $i: "; kubectl exec deploy/brokerage -n brokerage -- timeout 8 node -e "const{Client}=require('pg');const s=Date.now();const c=new Client({host:process.env.DATABASE_HOST,port:process.env.DATABASE_PORT,user:process.env.DATABASE_USER,password:process.env.DATABASE_PASSWORD,database:process.env.DATABASE_NAME,ssl:{rejectUnauthorized:false},connectionTimeoutMillis:6000});c.connect().then(()=>{console.log('OK',Date.now()-s,'ms');c.end()}).catch(e=>{console.log('FAIL',Date.now()-s,'ms');c.end()})" 2>&1 | tail -1; done
```

### STAGE (will show intermittent failures):
```bash
echo "=== STAGE: Testing DB connections (Pod → GWLBE → Palo Alto → GWLBE → DB) ===" && export AWS_PROFILE=stage-admin && aws eks update-kubeconfig --name sscawse1gae-eks-1 --region us-east-1 2>/dev/null && for i in 1 2 3 4 5 6 7 8 9 10; do echo -n "Test $i: "; kubectl exec deploy/brokerage -n brokerage -- timeout 8 node -e "const{Client}=require('pg');const s=Date.now();const c=new Client({host:process.env.DATABASE_HOST,port:process.env.DATABASE_PORT,user:process.env.DATABASE_USER,password:process.env.DATABASE_PASSWORD,database:process.env.DATABASE_NAME,ssl:{rejectUnauthorized:false},connectionTimeoutMillis:6000});c.connect().then(()=>{console.log('OK',Date.now()-s,'ms');c.end()}).catch(e=>{console.log('FAIL',Date.now()-s,'ms');c.end()})" 2>&1 | tail -1; done
```

---

## 8. Test All Microservices

These commands test all database microservices (brokerage, auth, documents, consumer).

### PROD - All Microservices:

**Brokerage:**
```bash
echo "=== PROD: BROKERAGE DB connections (Pod → GWLBE → Palo Alto → GWLBE → DB) ===" && export AWS_PROFILE=prod-admin && aws eks update-kubeconfig --name sscawse1pae-eks-1 --region us-east-1 2>/dev/null && for i in 1 2 3 4 5 6 7 8 9 10; do echo -n "Test $i: "; kubectl exec deploy/brokerage -n brokerage -- timeout 8 node -e "const{Client}=require('pg');const s=Date.now();const c=new Client({host:process.env.DATABASE_HOST,port:process.env.DATABASE_PORT,user:process.env.DATABASE_USER,password:process.env.DATABASE_PASSWORD,database:process.env.DATABASE_NAME,ssl:{rejectUnauthorized:false},connectionTimeoutMillis:6000});c.connect().then(()=>{console.log('OK',Date.now()-s,'ms');c.end()}).catch(e=>{console.log('FAIL',Date.now()-s,'ms');c.end()})" 2>&1 | tail -1; done
```

**Auth:**
```bash
echo "=== PROD: AUTH DB connections (Pod → GWLBE → Palo Alto → GWLBE → DB) ===" && export AWS_PROFILE=prod-admin && aws eks update-kubeconfig --name sscawse1pae-eks-1 --region us-east-1 2>/dev/null && for i in 1 2 3 4 5 6 7 8 9 10; do echo -n "Test $i: "; kubectl exec deploy/auth -n authservice -- timeout 8 node -e "const{Client}=require('pg');const s=Date.now();const c=new Client({host:process.env.DATABASE_HOST,port:process.env.DATABASE_PORT,user:process.env.DATABASE_USER,password:process.env.DATABASE_PASSWORD,database:process.env.DATABASE_NAME,ssl:{rejectUnauthorized:false},connectionTimeoutMillis:6000});c.connect().then(()=>{console.log('OK',Date.now()-s,'ms');c.end()}).catch(e=>{console.log('FAIL',Date.now()-s,'ms');c.end()})" 2>&1 | tail -1; done
```

**Documents:**
```bash
echo "=== PROD: DOCUMENTS DB connections (Pod → GWLBE → Palo Alto → GWLBE → DB) ===" && export AWS_PROFILE=prod-admin && aws eks update-kubeconfig --name sscawse1pae-eks-1 --region us-east-1 2>/dev/null && for i in 1 2 3 4 5 6 7 8 9 10; do echo -n "Test $i: "; kubectl exec deploy/documents -n documents -- timeout 8 node -e "const{Client}=require('pg');const s=Date.now();const c=new Client({host:process.env.DATABASE_HOST,port:process.env.DATABASE_PORT,user:process.env.DATABASE_USER,password:process.env.DATABASE_PASSWORD,database:process.env.DATABASE_NAME,ssl:{rejectUnauthorized:false},connectionTimeoutMillis:6000});c.connect().then(()=>{console.log('OK',Date.now()-s,'ms');c.end()}).catch(e=>{console.log('FAIL',Date.now()-s,'ms');c.end()})" 2>&1 | tail -1; done
```

**Consumer:**
```bash
echo "=== PROD: CONSUMER DB connections (Pod → GWLBE → Palo Alto → GWLBE → DB) ===" && export AWS_PROFILE=prod-admin && aws eks update-kubeconfig --name sscawse1pae-eks-1 --region us-east-1 2>/dev/null && for i in 1 2 3 4 5 6 7 8 9 10; do echo -n "Test $i: "; kubectl exec deploy/consumer -n consumer -- timeout 8 node -e "const{Client}=require('pg');const s=Date.now();const c=new Client({host:process.env.DATABASE_HOST,port:process.env.DATABASE_PORT,user:process.env.DATABASE_USER,password:process.env.DATABASE_PASSWORD,database:process.env.DATABASE_NAME,ssl:{rejectUnauthorized:false},connectionTimeoutMillis:6000});c.connect().then(()=>{console.log('OK',Date.now()-s,'ms');c.end()}).catch(e=>{console.log('FAIL',Date.now()-s,'ms');c.end()})" 2>&1 | tail -1; done
```

### DEV - All Microservices:

**Brokerage:**
```bash
echo "=== DEV: BROKERAGE DB connections (Pod → local VPC routing → DB) ===" && export AWS_PROFILE=dev-admin && aws eks update-kubeconfig --name sscawse1VAE-eks-1 --region us-east-1 2>/dev/null && for i in 1 2 3 4 5 6 7 8 9 10; do echo -n "Test $i: "; kubectl exec deploy/brokerage -n brokerage -- timeout 8 node -e "const{Client}=require('pg');const s=Date.now();const c=new Client({host:process.env.DATABASE_HOST,port:process.env.DATABASE_PORT,user:process.env.DATABASE_USER,password:process.env.DATABASE_PASSWORD,database:process.env.DATABASE_NAME,ssl:{rejectUnauthorized:false},connectionTimeoutMillis:6000});c.connect().then(()=>{console.log('OK',Date.now()-s,'ms');c.end()}).catch(e=>{console.log('FAIL',Date.now()-s,'ms');c.end()})" 2>&1 | tail -1; done
```

**Auth:**
```bash
echo "=== DEV: AUTH DB connections (Pod → local VPC routing → DB) ===" && export AWS_PROFILE=dev-admin && aws eks update-kubeconfig --name sscawse1VAE-eks-1 --region us-east-1 2>/dev/null && for i in 1 2 3 4 5 6 7 8 9 10; do echo -n "Test $i: "; kubectl exec deploy/auth -n authservice -- timeout 8 node -e "const{Client}=require('pg');const s=Date.now();const c=new Client({host:process.env.DATABASE_HOST,port:process.env.DATABASE_PORT,user:process.env.DATABASE_USER,password:process.env.DATABASE_PASSWORD,database:process.env.DATABASE_NAME,ssl:{rejectUnauthorized:false},connectionTimeoutMillis:6000});c.connect().then(()=>{console.log('OK',Date.now()-s,'ms');c.end()}).catch(e=>{console.log('FAIL',Date.now()-s,'ms');c.end()})" 2>&1 | tail -1; done
```

**Documents:**
```bash
echo "=== DEV: DOCUMENTS DB connections (Pod → local VPC routing → DB) ===" && export AWS_PROFILE=dev-admin && aws eks update-kubeconfig --name sscawse1VAE-eks-1 --region us-east-1 2>/dev/null && for i in 1 2 3 4 5 6 7 8 9 10; do echo -n "Test $i: "; kubectl exec deploy/documents -n documents -- timeout 8 node -e "const{Client}=require('pg');const s=Date.now();const c=new Client({host:process.env.DATABASE_HOST,port:process.env.DATABASE_PORT,user:process.env.DATABASE_USER,password:process.env.DATABASE_PASSWORD,database:process.env.DATABASE_NAME,ssl:{rejectUnauthorized:false},connectionTimeoutMillis:6000});c.connect().then(()=>{console.log('OK',Date.now()-s,'ms');c.end()}).catch(e=>{console.log('FAIL',Date.now()-s,'ms');c.end()})" 2>&1 | tail -1; done
```

**Consumer:**
```bash
echo "=== DEV: CONSUMER DB connections (Pod → local VPC routing → DB) ===" && export AWS_PROFILE=dev-admin && aws eks update-kubeconfig --name sscawse1VAE-eks-1 --region us-east-1 2>/dev/null && for i in 1 2 3 4 5 6 7 8 9 10; do echo -n "Test $i: "; kubectl exec deploy/consumer -n consumer -- timeout 8 node -e "const{Client}=require('pg');const s=Date.now();const c=new Client({host:process.env.DATABASE_HOST,port:process.env.DATABASE_PORT,user:process.env.DATABASE_USER,password:process.env.DATABASE_PASSWORD,database:process.env.DATABASE_NAME,ssl:{rejectUnauthorized:false},connectionTimeoutMillis:6000});c.connect().then(()=>{console.log('OK',Date.now()-s,'ms');c.end()}).catch(e=>{console.log('FAIL',Date.now()-s,'ms');c.end()})" 2>&1 | tail -1; done
```

### TEST - All Microservices:

**Brokerage:**
```bash
echo "=== TEST: BROKERAGE DB connections (Pod → GWLBE → Palo Alto → GWLBE → DB) ===" && export AWS_PROFILE=test-admin && aws eks update-kubeconfig --name sscawse1tae-eks-1 --region us-east-1 2>/dev/null && for i in 1 2 3 4 5 6 7 8 9 10; do echo -n "Test $i: "; kubectl exec deploy/brokerage -n brokerage -- timeout 8 node -e "const{Client}=require('pg');const s=Date.now();const c=new Client({host:process.env.DATABASE_HOST,port:process.env.DATABASE_PORT,user:process.env.DATABASE_USER,password:process.env.DATABASE_PASSWORD,database:process.env.DATABASE_NAME,ssl:{rejectUnauthorized:false},connectionTimeoutMillis:6000});c.connect().then(()=>{console.log('OK',Date.now()-s,'ms');c.end()}).catch(e=>{console.log('FAIL',Date.now()-s,'ms');c.end()})" 2>&1 | tail -1; done
```

**Auth:**
```bash
echo "=== TEST: AUTH DB connections (Pod → GWLBE → Palo Alto → GWLBE → DB) ===" && export AWS_PROFILE=test-admin && aws eks update-kubeconfig --name sscawse1tae-eks-1 --region us-east-1 2>/dev/null && for i in 1 2 3 4 5 6 7 8 9 10; do echo -n "Test $i: "; kubectl exec deploy/auth -n authservice -- timeout 8 node -e "const{Client}=require('pg');const s=Date.now();const c=new Client({host:process.env.DATABASE_HOST,port:process.env.DATABASE_PORT,user:process.env.DATABASE_USER,password:process.env.DATABASE_PASSWORD,database:process.env.DATABASE_NAME,ssl:{rejectUnauthorized:false},connectionTimeoutMillis:6000});c.connect().then(()=>{console.log('OK',Date.now()-s,'ms');c.end()}).catch(e=>{console.log('FAIL',Date.now()-s,'ms');c.end()})" 2>&1 | tail -1; done
```

**Documents:**
```bash
echo "=== TEST: DOCUMENTS DB connections (Pod → GWLBE → Palo Alto → GWLBE → DB) ===" && export AWS_PROFILE=test-admin && aws eks update-kubeconfig --name sscawse1tae-eks-1 --region us-east-1 2>/dev/null && for i in 1 2 3 4 5 6 7 8 9 10; do echo -n "Test $i: "; kubectl exec deploy/documents -n documents -- timeout 8 node -e "const{Client}=require('pg');const s=Date.now();const c=new Client({host:process.env.DATABASE_HOST,port:process.env.DATABASE_PORT,user:process.env.DATABASE_USER,password:process.env.DATABASE_PASSWORD,database:process.env.DATABASE_NAME,ssl:{rejectUnauthorized:false},connectionTimeoutMillis:6000});c.connect().then(()=>{console.log('OK',Date.now()-s,'ms');c.end()}).catch(e=>{console.log('FAIL',Date.now()-s,'ms');c.end()})" 2>&1 | tail -1; done
```

**Consumer:**
```bash
echo "=== TEST: CONSUMER DB connections (Pod → GWLBE → Palo Alto → GWLBE → DB) ===" && export AWS_PROFILE=test-admin && aws eks update-kubeconfig --name sscawse1tae-eks-1 --region us-east-1 2>/dev/null && for i in 1 2 3 4 5 6 7 8 9 10; do echo -n "Test $i: "; kubectl exec deploy/consumer -n consumer -- timeout 8 node -e "const{Client}=require('pg');const s=Date.now();const c=new Client({host:process.env.DATABASE_HOST,port:process.env.DATABASE_PORT,user:process.env.DATABASE_USER,password:process.env.DATABASE_PASSWORD,database:process.env.DATABASE_NAME,ssl:{rejectUnauthorized:false},connectionTimeoutMillis:6000});c.connect().then(()=>{console.log('OK',Date.now()-s,'ms');c.end()}).catch(e=>{console.log('FAIL',Date.now()-s,'ms');c.end()})" 2>&1 | tail -1; done
```

### STAGE - All Microservices:

**Brokerage:**
```bash
echo "=== STAGE: BROKERAGE DB connections (Pod → GWLBE → Palo Alto → GWLBE → DB) ===" && export AWS_PROFILE=stage-admin && aws eks update-kubeconfig --name sscawse1gae-eks-1 --region us-east-1 2>/dev/null && for i in 1 2 3 4 5 6 7 8 9 10; do echo -n "Test $i: "; kubectl exec deploy/brokerage -n brokerage -- timeout 8 node -e "const{Client}=require('pg');const s=Date.now();const c=new Client({host:process.env.DATABASE_HOST,port:process.env.DATABASE_PORT,user:process.env.DATABASE_USER,password:process.env.DATABASE_PASSWORD,database:process.env.DATABASE_NAME,ssl:{rejectUnauthorized:false},connectionTimeoutMillis:6000});c.connect().then(()=>{console.log('OK',Date.now()-s,'ms');c.end()}).catch(e=>{console.log('FAIL',Date.now()-s,'ms');c.end()})" 2>&1 | tail -1; done
```

**Auth:**
```bash
echo "=== STAGE: AUTH DB connections (Pod → GWLBE → Palo Alto → GWLBE → DB) ===" && export AWS_PROFILE=stage-admin && aws eks update-kubeconfig --name sscawse1gae-eks-1 --region us-east-1 2>/dev/null && for i in 1 2 3 4 5 6 7 8 9 10; do echo -n "Test $i: "; kubectl exec deploy/auth -n authservice -- timeout 8 node -e "const{Client}=require('pg');const s=Date.now();const c=new Client({host:process.env.DATABASE_HOST,port:process.env.DATABASE_PORT,user:process.env.DATABASE_USER,password:process.env.DATABASE_PASSWORD,database:process.env.DATABASE_NAME,ssl:{rejectUnauthorized:false},connectionTimeoutMillis:6000});c.connect().then(()=>{console.log('OK',Date.now()-s,'ms');c.end()}).catch(e=>{console.log('FAIL',Date.now()-s,'ms');c.end()})" 2>&1 | tail -1; done
```

**Documents:**
```bash
echo "=== STAGE: DOCUMENTS DB connections (Pod → GWLBE → Palo Alto → GWLBE → DB) ===" && export AWS_PROFILE=stage-admin && aws eks update-kubeconfig --name sscawse1gae-eks-1 --region us-east-1 2>/dev/null && for i in 1 2 3 4 5 6 7 8 9 10; do echo -n "Test $i: "; kubectl exec deploy/documents -n documents -- timeout 8 node -e "const{Client}=require('pg');const s=Date.now();const c=new Client({host:process.env.DATABASE_HOST,port:process.env.DATABASE_PORT,user:process.env.DATABASE_USER,password:process.env.DATABASE_PASSWORD,database:process.env.DATABASE_NAME,ssl:{rejectUnauthorized:false},connectionTimeoutMillis:6000});c.connect().then(()=>{console.log('OK',Date.now()-s,'ms');c.end()}).catch(e=>{console.log('FAIL',Date.now()-s,'ms');c.end()})" 2>&1 | tail -1; done
```

**Consumer:**
```bash
echo "=== STAGE: CONSUMER DB connections (Pod → GWLBE → Palo Alto → GWLBE → DB) ===" && export AWS_PROFILE=stage-admin && aws eks update-kubeconfig --name sscawse1gae-eks-1 --region us-east-1 2>/dev/null && for i in 1 2 3 4 5 6 7 8 9 10; do echo -n "Test $i: "; kubectl exec deploy/consumer -n consumer -- timeout 8 node -e "const{Client}=require('pg');const s=Date.now();const c=new Client({host:process.env.DATABASE_HOST,port:process.env.DATABASE_PORT,user:process.env.DATABASE_USER,password:process.env.DATABASE_PASSWORD,database:process.env.DATABASE_NAME,ssl:{rejectUnauthorized:false},connectionTimeoutMillis:6000});c.connect().then(()=>{console.log('OK',Date.now()-s,'ms');c.end()}).catch(e=>{console.log('FAIL',Date.now()-s,'ms');c.end()})" 2>&1 | tail -1; done
```

---

## Summary for Networking Team

### Evidence:
1. **DEV (local routing):** 100% DB connection success
2. **Stage/Prod/Test (Palo Alto routing):** 40-80% success rate (intermittent)

### Root Cause:
- GWLBE routes for DB subnets send traffic through Palo Alto firewall
- Palo Alto is dropping/timing out new TLS connections intermittently
- Failures show ~6 second timeout (matches Palo Alto "Discard Default" setting)

### Request:
- Investigate why Palo Alto is dropping PostgreSQL TLS connections
- Consider removing GWLBE routes for internal DB traffic (like DEV environment)
