# Database Schema Inspection Commands

Commands for inspecting database schemas across all microservices. These can be run from pods via Rancher or kubectl.

---

## 1. Set Environment Context

```bash
# DEV
export AWS_PROFILE=dev-admin && aws eks update-kubeconfig --name sscawse1VAE-eks-1 --region us-east-1
```

```bash
# TEST
export AWS_PROFILE=test-admin && aws eks update-kubeconfig --name sscawse1tae-eks-1 --region us-east-1
```

```bash
# STAGE
export AWS_PROFILE=stage-admin && aws eks update-kubeconfig --name sscawse1gae-eks-1 --region us-east-1
```

```bash
# PROD
export AWS_PROFILE=prod-admin && aws eks update-kubeconfig --name sscawse1pae-eks-1 --region us-east-1
```

---

## 2. Brokerage Schema Inspection

### List all tables in brokerage schema

```bash
kubectl exec -n brokerage deploy/brokerage -- node -e "
const { Client } = require('pg');
const client = new Client({ 
  host: process.env.DATABASE_HOST,
  port: process.env.DATABASE_PORT,
  database: process.env.DATABASE_NAME,
  user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  ssl: { rejectUnauthorized: false }
});
client.connect()
  .then(() => client.query(\"SELECT table_name FROM information_schema.tables WHERE table_schema = 'brokerage' ORDER BY table_name\"))
  .then(r => console.log('Tables:', r.rows.map(row => row.table_name)))
  .catch(e => console.error('Error:', e.message))
  .finally(() => client.end());
"
```

### Inspect agents table columns

```bash
kubectl exec -n brokerage deploy/brokerage -- node -e "
const { Client } = require('pg');
const client = new Client({ 
  host: process.env.DATABASE_HOST,
  port: process.env.DATABASE_PORT,
  database: process.env.DATABASE_NAME,
  user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  ssl: { rejectUnauthorized: false }
});
client.connect()
  .then(() => client.query(\"SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_schema = 'brokerage' AND table_name = 'agents' ORDER BY ordinal_position\"))
  .then(r => console.log(r.rows))
  .catch(e => console.error('Error:', e.message))
  .finally(() => client.end());
"
```

### Inspect transactions table columns

```bash
kubectl exec -n brokerage deploy/brokerage -- node -e "
const { Client } = require('pg');
const client = new Client({ 
  host: process.env.DATABASE_HOST,
  port: process.env.DATABASE_PORT,
  database: process.env.DATABASE_NAME,
  user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  ssl: { rejectUnauthorized: false }
});
client.connect()
  .then(() => client.query(\"SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_schema = 'brokerage' AND table_name = 'transactions' ORDER BY ordinal_position\"))
  .then(r => console.log(r.rows))
  .catch(e => console.error('Error:', e.message))
  .finally(() => client.end());
"
```

### Check migration history

```bash
kubectl exec -n brokerage deploy/brokerage -- node -e "
const { Client } = require('pg');
const client = new Client({ 
  host: process.env.DATABASE_HOST,
  port: process.env.DATABASE_PORT,
  database: process.env.DATABASE_NAME,
  user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  ssl: { rejectUnauthorized: false }
});
client.connect()
  .then(() => client.query(\"SELECT name, timestamp FROM brokerage.migrations ORDER BY timestamp DESC LIMIT 20\"))
  .then(r => console.log(r.rows))
  .catch(e => console.error('Error:', e.message))
  .finally(() => client.end());
"
```

---

## 3. Auth Schema Inspection

### List all tables in auth schema

```bash
kubectl exec -n authservice deploy/auth -- node -e "
const { Client } = require('pg');
const client = new Client({ 
  host: process.env.DATABASE_HOST,
  port: process.env.DATABASE_PORT,
  database: process.env.DATABASE_NAME,
  user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  ssl: { rejectUnauthorized: false }
});
client.connect()
  .then(() => client.query(\"SELECT table_name FROM information_schema.tables WHERE table_schema = 'auth' ORDER BY table_name\"))
  .then(r => console.log('Tables:', r.rows.map(row => row.table_name)))
  .catch(e => console.error('Error:', e.message))
  .finally(() => client.end());
"
```

### Inspect users table columns

```bash
kubectl exec -n authservice deploy/auth -- node -e "
const { Client } = require('pg');
const client = new Client({ 
  host: process.env.DATABASE_HOST,
  port: process.env.DATABASE_PORT,
  database: process.env.DATABASE_NAME,
  user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  ssl: { rejectUnauthorized: false }
});
client.connect()
  .then(() => client.query(\"SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_schema = 'auth' AND table_name = 'users' ORDER BY ordinal_position\"))
  .then(r => console.log(r.rows))
  .catch(e => console.error('Error:', e.message))
  .finally(() => client.end());
"
```

### Check migration history

```bash
kubectl exec -n authservice deploy/auth -- node -e "
const { Client } = require('pg');
const client = new Client({ 
  host: process.env.DATABASE_HOST,
  port: process.env.DATABASE_PORT,
  database: process.env.DATABASE_NAME,
  user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  ssl: { rejectUnauthorized: false }
});
client.connect()
  .then(() => client.query(\"SELECT name, timestamp FROM auth.migrations ORDER BY timestamp DESC LIMIT 20\"))
  .then(r => console.log(r.rows))
  .catch(e => console.error('Error:', e.message))
  .finally(() => client.end());
"
```

---

## 4. Documents Schema Inspection

### List all tables in documents schema

```bash
kubectl exec -n documents deploy/documents -- node -e "
const { Client } = require('pg');
const client = new Client({ 
  host: process.env.DATABASE_HOST,
  port: process.env.DATABASE_PORT,
  database: process.env.DATABASE_NAME,
  user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  ssl: { rejectUnauthorized: false }
});
client.connect()
  .then(() => client.query(\"SELECT table_name FROM information_schema.tables WHERE table_schema = 'documents' ORDER BY table_name\"))
  .then(r => console.log('Tables:', r.rows.map(row => row.table_name)))
  .catch(e => console.error('Error:', e.message))
  .finally(() => client.end());
"
```

### Inspect documents table columns

```bash
kubectl exec -n documents deploy/documents -- node -e "
const { Client } = require('pg');
const client = new Client({ 
  host: process.env.DATABASE_HOST,
  port: process.env.DATABASE_PORT,
  database: process.env.DATABASE_NAME,
  user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  ssl: { rejectUnauthorized: false }
});
client.connect()
  .then(() => client.query(\"SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_schema = 'documents' AND table_name = 'documents' ORDER BY ordinal_position\"))
  .then(r => console.log(r.rows))
  .catch(e => console.error('Error:', e.message))
  .finally(() => client.end());
"
```

### Check migration history

```bash
kubectl exec -n documents deploy/documents -- node -e "
const { Client } = require('pg');
const client = new Client({ 
  host: process.env.DATABASE_HOST,
  port: process.env.DATABASE_PORT,
  database: process.env.DATABASE_NAME,
  user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  ssl: { rejectUnauthorized: false }
});
client.connect()
  .then(() => client.query(\"SELECT name, timestamp FROM documents.migrations ORDER BY timestamp DESC LIMIT 20\"))
  .then(r => console.log(r.rows))
  .catch(e => console.error('Error:', e.message))
  .finally(() => client.end());
"
```

---

## 5. Consumer Schema Inspection

### List all tables in consumer schema

```bash
kubectl exec -n consumer deploy/consumer -- node -e "
const { Client } = require('pg');
const client = new Client({ 
  host: process.env.DATABASE_HOST,
  port: process.env.DATABASE_PORT,
  database: process.env.DATABASE_NAME,
  user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  ssl: { rejectUnauthorized: false }
});
client.connect()
  .then(() => client.query(\"SELECT table_name FROM information_schema.tables WHERE table_schema = 'consumer' ORDER BY table_name\"))
  .then(r => console.log('Tables:', r.rows.map(row => row.table_name)))
  .catch(e => console.error('Error:', e.message))
  .finally(() => client.end());
"
```

### Inspect consumers table columns

```bash
kubectl exec -n consumer deploy/consumer -- node -e "
const { Client } = require('pg');
const client = new Client({ 
  host: process.env.DATABASE_HOST,
  port: process.env.DATABASE_PORT,
  database: process.env.DATABASE_NAME,
  user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  ssl: { rejectUnauthorized: false }
});
client.connect()
  .then(() => client.query(\"SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_schema = 'consumer' AND table_name = 'consumers' ORDER BY ordinal_position\"))
  .then(r => console.log(r.rows))
  .catch(e => console.error('Error:', e.message))
  .finally(() => client.end());
"
```

### Check migration history

```bash
kubectl exec -n consumer deploy/consumer -- node -e "
const { Client } = require('pg');
const client = new Client({ 
  host: process.env.DATABASE_HOST,
  port: process.env.DATABASE_PORT,
  database: process.env.DATABASE_NAME,
  user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  ssl: { rejectUnauthorized: false }
});
client.connect()
  .then(() => client.query(\"SELECT name, timestamp FROM consumer.migrations ORDER BY timestamp DESC LIMIT 20\"))
  .then(r => console.log(r.rows))
  .catch(e => console.error('Error:', e.message))
  .finally(() => client.end());
"
```

---

## 6. Generic Query Template

Use this template to run any SQL query from a pod:

```bash
kubectl exec -n <NAMESPACE> deploy/<DEPLOYMENT> -- node -e "
const { Client } = require('pg');
const client = new Client({ 
  host: process.env.DATABASE_HOST,
  port: process.env.DATABASE_PORT,
  database: process.env.DATABASE_NAME,
  user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  ssl: { rejectUnauthorized: false }
});
client.connect()
  .then(() => client.query('<YOUR_SQL_QUERY>'))
  .then(r => console.log(r.rows))
  .catch(e => console.error('Error:', e.message))
  .finally(() => client.end());
"
```

| Service | Namespace | Deployment | Schema |
|---------|-----------|------------|--------|
| Auth | authservice | auth | auth |
| Brokerage | brokerage | brokerage | brokerage |
| Documents | documents | documents | documents |
| Consumer | consumer | consumer | consumer |
| Messaging | messaging | messaging | messaging |

---

## 7. Schema Fix Commands

### Add missing column

```bash
kubectl exec -n <NAMESPACE> deploy/<DEPLOYMENT> -- node -e "
const { Client } = require('pg');
const client = new Client({ 
  host: process.env.DATABASE_HOST,
  port: process.env.DATABASE_PORT,
  database: process.env.DATABASE_NAME,
  user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  ssl: { rejectUnauthorized: false }
});
client.connect()
  .then(() => client.query('ALTER TABLE <SCHEMA>.<TABLE> ADD COLUMN IF NOT EXISTS <COLUMN_NAME> <DATA_TYPE>'))
  .then(r => console.log('SUCCESS: Column added'))
  .catch(e => console.error('Error:', e.message))
  .finally(() => client.end());
"
```

### Example: Add commission_percentage to brokerage.agents

```bash
kubectl exec -n brokerage deploy/brokerage -- node -e "
const { Client } = require('pg');
const client = new Client({ 
  host: process.env.DATABASE_HOST,
  port: process.env.DATABASE_PORT,
  database: process.env.DATABASE_NAME,
  user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  ssl: { rejectUnauthorized: false }
});
client.connect()
  .then(() => client.query('ALTER TABLE brokerage.agents ADD COLUMN IF NOT EXISTS commission_percentage DECIMAL(5,2)'))
  .then(r => console.log('SUCCESS: commission_percentage column added'))
  .catch(e => console.error('Error:', e.message))
  .finally(() => client.end());
"
```

---

## 8. Rancher Shell Access

For developers using Rancher:

1. Navigate to the cluster (test/stage/prod)
2. Go to **Workloads** → **Deployments**
3. Find the deployment (auth, brokerage, documents, consumer)
4. Click the **⋮** menu → **Execute Shell**
5. Run `node` to start a Node.js REPL
6. Paste the following (without kubectl exec prefix):

```javascript
const { Client } = require('pg');
const client = new Client({ 
  host: process.env.DATABASE_HOST,
  port: process.env.DATABASE_PORT,
  database: process.env.DATABASE_NAME,
  user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  ssl: { rejectUnauthorized: false }
});

// Connect and run query
client.connect()
  .then(() => client.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_schema = '<SCHEMA>' AND table_name = '<TABLE>' ORDER BY ordinal_position"))
  .then(r => console.log(r.rows))
  .catch(e => console.error('Error:', e.message))
  .finally(() => client.end());
```

Replace `<SCHEMA>` and `<TABLE>` with the appropriate values.
