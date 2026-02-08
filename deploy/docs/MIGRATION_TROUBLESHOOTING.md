# Migration Troubleshooting Guide

Commands used to diagnose and resolve migration failures during deployment.

---

## Incident: Feb 4, 2026 - Stage Brokerage Migration Failure

**Symptom:** Brokerage pods stuck in `Init:CrashLoopBackOff` with `run-migrations` init container failing.

**Root Cause:** Migration `BLD489ImmutableParties1769697813361` failed because a user record had NULL `first_name`/`last_name`, and the migration tried to set `first_name` as NOT NULL after backfilling from `auth.auth_users`.

---

## 1. Set Environment Context

```bash
# STAGE
export AWS_PROFILE=stage-admin && aws eks update-kubeconfig --name sscawse1gae-eks-1 --region us-east-1

# PROD
export AWS_PROFILE=prod-admin && aws eks update-kubeconfig --name sscawse1pae-eks-1 --region us-east-1

# TEST
export AWS_PROFILE=test-admin && aws eks update-kubeconfig --name sscawse1tae-eks-1 --region us-east-1
```

---

## 2. Check Pod Status

```bash
kubectl get pods -n brokerage
```

Look for `Init:CrashLoopBackOff` or `Init:Error` status.

---

## 3. Get Migration Logs from Failing Pod

```bash
# Get logs from the init container (run-migrations)
kubectl logs -n brokerage <pod-name> -c run-migrations --tail=100

# Example with specific pod:
kubectl logs -n brokerage brokerage-5f658f9b9-jpg4p -c run-migrations --tail=100
```

**Key error to look for:**
```
error: column "first_name" of relation "parties" contains null values
Migration "BLD489ImmutableParties1769697813361" failed
```

---

## 4. Investigate Data Issues

### Find parties that would have NULL first_name after migration backfill:

```bash
kubectl exec -n brokerage deploy/brokerage -- node -e "
const { Client } = require('pg');
const c = new Client({host:process.env.DATABASE_HOST,port:process.env.DATABASE_PORT,database:process.env.DATABASE_NAME,user:process.env.DATABASE_USER,password:process.env.DATABASE_PASSWORD,ssl:{rejectUnauthorized:false}});
c.connect().then(async()=>{
  const r = await c.query(\`
    SELECT p.id as party_id, p.user_id, u.id as auth_id, u.first_name, u.last_name, u.email
    FROM brokerage.parties p
    LEFT JOIN auth.auth_users u ON p.user_id = u.id::text
    WHERE u.id IS NULL OR u.first_name IS NULL
  \`);
  console.log('Parties that would have NULL first_name:', r.rows.length);
  console.log(JSON.stringify(r.rows, null, 2));
}).catch(e=>console.error(e.message)).finally(()=>c.end());
"
```

### Get details on the problematic user:

```bash
kubectl exec -n brokerage deploy/brokerage -- node -e "
const { Client } = require('pg');
const c = new Client({host:process.env.DATABASE_HOST,port:process.env.DATABASE_PORT,database:process.env.DATABASE_NAME,user:process.env.DATABASE_USER,password:process.env.DATABASE_PASSWORD,ssl:{rejectUnauthorized:false}});
c.connect().then(async()=>{
  const r = await c.query(\"SELECT id, email, first_name, last_name, created_at FROM auth.auth_users WHERE id = '<USER_ID>'\");
  console.log('User:', JSON.stringify(r.rows[0], null, 2));
}).catch(e=>console.error(e.message)).finally(()=>c.end());
"
```

---

## 5. Apply Data Fix

### Update the user with missing first_name/last_name:

```bash
kubectl exec -n brokerage deploy/brokerage -- node -e "
const { Client } = require('pg');
const c = new Client({host:process.env.DATABASE_HOST,port:process.env.DATABASE_PORT,database:process.env.DATABASE_NAME,user:process.env.DATABASE_USER,password:process.env.DATABASE_PASSWORD,ssl:{rejectUnauthorized:false}});
c.connect().then(async()=>{
  // Verify before
  const before = await c.query(\"SELECT id, email, first_name, last_name FROM auth.auth_users WHERE id = '<USER_ID>'\");
  console.log('BEFORE:', before.rows[0]);
  
  // Apply fix
  const result = await c.query(\"UPDATE auth.auth_users SET first_name = '<FIRST>', last_name = '<LAST>' WHERE id = '<USER_ID>' RETURNING id, email, first_name, last_name\");
  console.log('AFTER:', result.rows[0]);
  console.log('Rows updated:', result.rowCount);
}).catch(e=>console.error('ERROR:', e.message)).finally(()=>c.end());
"
```

**Example from Feb 4 incident:**
```bash
# User: ericrodriguez@homeservices.com
# ID: 019c28d7-2d7e-7d48-aa49-14e2a4021b08
UPDATE auth.auth_users SET first_name = 'Eric', last_name = 'Rodriguez' 
WHERE id = '019c28d7-2d7e-7d48-aa49-14e2a4021b08';
```

---

## 6. Restart Pods to Retry Migration

### Option A: Delete failing pods (safer, keeps old healthy pod running)

```bash
kubectl delete pod -n brokerage <failing-pod-name>
```

### Option B: Rollout restart (restarts all pods)

```bash
kubectl rollout restart deployment/brokerage -n brokerage
kubectl rollout status deployment/brokerage -n brokerage --timeout=120s
```

---

## 7. Verify Migration Success

### Check migration logs on new pod:

```bash
kubectl logs -n brokerage -l app=brokerage -c run-migrations --tail=50
```

**Success output:**
```
Migration BLD489ImmutableParties1769697813361 has been executed successfully.
No migrations are pending
```

### Verify pods are running:

```bash
kubectl get pods -n brokerage
```

Should show pods in `Running` state with new image tag.

---

## 8. Check Current Migration State

```bash
kubectl exec -n brokerage deploy/brokerage -- node -e "
const { Client } = require('pg');
const c = new Client({host:process.env.DATABASE_HOST,port:process.env.DATABASE_PORT,database:process.env.DATABASE_NAME,user:process.env.DATABASE_USER,password:process.env.DATABASE_PASSWORD,ssl:{rejectUnauthorized:false}});
c.connect().then(()=>c.query(\"SELECT name FROM brokerage.migrations ORDER BY timestamp DESC\")).then(r=>console.log('Migrations:',r.rows.map(row=>row.name))).catch(e=>console.error(e.message)).finally(()=>c.end());
"
```

---

## Prevention

For migrations that backfill data and add NOT NULL constraints:

1. **Use COALESCE** for NULL safety:
   ```sql
   UPDATE parties SET first_name = COALESCE(u.first_name, 'Unknown')
   ```

2. **Check data before migration** in lower environments:
   ```sql
   SELECT COUNT(*) FROM brokerage.parties p
   LEFT JOIN auth.auth_users u ON p.user_id = u.id::text
   WHERE u.first_name IS NULL;
   ```

3. **Test migrations** in TEST/STAGE before PROD with production-like data.

---

## See Also

- `MIGRATION_CHECK_COMMANDS.md` - Commands to check migration state across environments
- `DB_SCHEMA_INSPECTION.md` - Detailed schema inspection commands
- `DB_CONNECTIVITY_TEST_COMMANDS.md` - Connection testing
