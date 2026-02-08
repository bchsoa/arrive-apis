# Migration Check Commands

Use these commands to check database migration state across environments before promoting deployments.

---

## 1. Set Environment Context

```bash
# DEV
export AWS_PROFILE=dev-admin && aws eks update-kubeconfig --name sscawse1VAE-eks-1 --region us-east-1

# TEST
export AWS_PROFILE=test-admin && aws eks update-kubeconfig --name sscawse1tae-eks-1 --region us-east-1

# STAGE
export AWS_PROFILE=stage-admin && aws eks update-kubeconfig --name sscawse1gae-eks-1 --region us-east-1

# PROD
export AWS_PROFILE=prod-admin && aws eks update-kubeconfig --name sscawse1pae-eks-1 --region us-east-1
```

---

## 2. Check Brokerage Migrations

```bash
kubectl exec -n brokerage deploy/brokerage -- node -e "
const { Client } = require('pg');
const client = new Client({
  host: process.env.DATABASE_HOST, port: process.env.DATABASE_PORT,
  database: process.env.DATABASE_NAME, user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD, ssl: { rejectUnauthorized: false }
});
client.connect()
  .then(() => client.query(\"SELECT name FROM brokerage.migrations ORDER BY timestamp DESC\"))
  .then(r => console.log('Brokerage Migrations:', JSON.stringify(r.rows.map(row => row.name), null, 2)))
  .catch(e => console.error('Error:', e.message))
  .finally(() => client.end());
"
```

---

## 3. Check All Environments (One-Liners)

### DEV
```bash
export AWS_PROFILE=dev-admin && aws eks update-kubeconfig --name sscawse1VAE-eks-1 --region us-east-1 2>/dev/null && kubectl exec -n brokerage deploy/brokerage -- node -e "const{Client}=require('pg');const c=new Client({host:process.env.DATABASE_HOST,port:process.env.DATABASE_PORT,database:process.env.DATABASE_NAME,user:process.env.DATABASE_USER,password:process.env.DATABASE_PASSWORD,ssl:{rejectUnauthorized:false}});c.connect().then(()=>c.query(\"SELECT name FROM brokerage.migrations ORDER BY timestamp DESC\")).then(r=>console.log('DEV:',r.rows.map(row=>row.name))).catch(e=>console.error(e.message)).finally(()=>c.end())"
```

### TEST
```bash
export AWS_PROFILE=test-admin && aws eks update-kubeconfig --name sscawse1tae-eks-1 --region us-east-1 2>/dev/null && kubectl exec -n brokerage deploy/brokerage -- node -e "const{Client}=require('pg');const c=new Client({host:process.env.DATABASE_HOST,port:process.env.DATABASE_PORT,database:process.env.DATABASE_NAME,user:process.env.DATABASE_USER,password:process.env.DATABASE_PASSWORD,ssl:{rejectUnauthorized:false}});c.connect().then(()=>c.query(\"SELECT name FROM brokerage.migrations ORDER BY timestamp DESC\")).then(r=>console.log('TEST:',r.rows.map(row=>row.name))).catch(e=>console.error(e.message)).finally(()=>c.end())"
```

### STAGE
```bash
export AWS_PROFILE=stage-admin && aws eks update-kubeconfig --name sscawse1gae-eks-1 --region us-east-1 2>/dev/null && kubectl exec -n brokerage deploy/brokerage -- node -e "const{Client}=require('pg');const c=new Client({host:process.env.DATABASE_HOST,port:process.env.DATABASE_PORT,database:process.env.DATABASE_NAME,user:process.env.DATABASE_USER,password:process.env.DATABASE_PASSWORD,ssl:{rejectUnauthorized:false}});c.connect().then(()=>c.query(\"SELECT name FROM brokerage.migrations ORDER BY timestamp DESC\")).then(r=>console.log('STAGE:',r.rows.map(row=>row.name))).catch(e=>console.error(e.message)).finally(()=>c.end())"
```

### PROD
```bash
export AWS_PROFILE=prod-admin && aws eks update-kubeconfig --name sscawse1pae-eks-1 --region us-east-1 2>/dev/null && kubectl exec -n brokerage deploy/brokerage -- node -e "const{Client}=require('pg');const c=new Client({host:process.env.DATABASE_HOST,port:process.env.DATABASE_PORT,database:process.env.DATABASE_NAME,user:process.env.DATABASE_USER,password:process.env.DATABASE_PASSWORD,ssl:{rejectUnauthorized:false}});c.connect().then(()=>c.query(\"SELECT name FROM brokerage.migrations ORDER BY timestamp DESC\")).then(r=>console.log('PROD:',r.rows.map(row=>row.name))).catch(e=>console.error(e.message)).finally(()=>c.end())"
```

---

## 4. Compare Migrations Across Environments

Run all three one-liners above to get output like:

```
TEST: [
  "BLD440TransmitAgreements1769826510402",
  "BLD489ImmutableParties1769697813361",
  "BLD331AddAgentPreferences1769022120868",
  "BLDAddDraftStatus1768000000000",
  "BLD3621767930612292",
  ...
]

STAGE: [
  "BLD3621767930612292",
  "BLDPHMAddInsurancePhmSurveyFields1767627009921",
  ...
]

PROD: [
  "BLD331AddAgentPreferences1769022120868",
  "BLDAddDraftStatus1768000000000",
  "BLD3621767930612292",
  ...
]
```

Compare to identify which migrations are missing in each environment.

---

## 5. Example: Feb 4, 2026 Stage Promotion

Before promoting `c1cabdf2` to stage, we checked:

| Migration | TEST | STAGE | PROD |
|-----------|------|-------|------|
| `BLD440TransmitAgreements1769826510402` | ✅ | ❌ | ❌ |
| `BLD489ImmutableParties1769697813361` | ✅ | ❌ | ❌ |
| `BLD331AddAgentPreferences1769022120868` | ✅ | ❌ | ✅ |
| `BLDAddDraftStatus1768000000000` | ✅ | ❌ | ✅ |

**Conclusion:** Stage needed 4 migrations, Prod needed 2.

---

## 6. Verify Specific Table Exists

After deployment, verify a migration created expected tables:

```bash
kubectl exec -n brokerage deploy/brokerage -- node -e "
const { Client } = require('pg');
const client = new Client({
  host: process.env.DATABASE_HOST, port: process.env.DATABASE_PORT,
  database: process.env.DATABASE_NAME, user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD, ssl: { rejectUnauthorized: false }
});
client.connect()
  .then(() => client.query(\"SELECT table_name FROM information_schema.tables WHERE table_schema = 'brokerage' AND table_name IN ('offices', 'agents_offices')\"))
  .then(r => console.log('Tables found:', r.rows.map(row => row.table_name)))
  .catch(e => console.error('Error:', e.message))
  .finally(() => client.end());
"
```

---

## 7. Migration Files Location

Brokerage migrations are in:
```
hsoa-microservice-brokerage/src/db/migrations/
```

Current migrations (as of Feb 2026):
- `1764177031307-db-init.ts`
- `1764223458039-BLD-172-add-agent-company-commission.ts`
- `1765101161666-AddEnvelopeIdToTransactions.ts`
- `1765392087013-BLD-239-add-mortgage-questionnaire.ts`
- `1766417845873-BLD-302-split-company-address.ts`
- `1767627009921-BLD-PHM-add-insurance-phm-survey-fields.ts`
- `1767930612292-BLD-362-complete-to-completed.ts`
- `1768000000000-BLD-add-draft-status.ts`
- `1769022120868-BLD-331-add-agent-preferences.ts`
- `1769697813361-BLD-489-immutable-parties.ts`
- `1769826510402-BLD-440-transmit-agreements.ts`

---

## See Also

- `DB_SCHEMA_INSPECTION.md` - Detailed schema inspection commands
- `DB_CONNECTIVITY_TEST_COMMANDS.md` - Connection testing for Palo Alto issues
- `DOCUSIGN_CONFIG_GUIDE.md` - DocuSign configuration inspection, updates, and testing
- `DOCUSIGN_SECRET_SWAP_PROCEDURE.md` - DocuSign secret rotation (integration key, private key)
