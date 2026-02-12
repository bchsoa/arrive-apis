---
name: create-microservice
description: Scaffold a new hsoa-microservice-* (and optionally hsoa-api-*) project in the monorepo
argument-hint: [service-name]
disable-model-invocation: true
---

# Create Microservice Project

Scaffold a new `hsoa-microservice-$ARGUMENTS` in this monorepo, and optionally its companion `hsoa-api-$ARGUMENTS` package.

**The service name is: `$ARGUMENTS`** (just the short name, e.g. "inventory", not the full package name)

If no argument was provided (i.e. `$ARGUMENTS` is empty), ask the user for a service name before proceeding.

## File templates

All file contents are defined in [template.md](template.md). Reference it for every file you create.

## Steps

### 1. Ask about API package

Use the `AskUserQuestion` tool to ask:

> Should an API package (`hsoa-api-{name}`) be created alongside the microservice?

Options:
- **Yes (Recommended)** - Creates both `hsoa-microservice-{name}` and `hsoa-api-{name}` with the microservice depending on the API package
- **No** - Creates only `hsoa-microservice-{name}`

### 2. Validate

- The name must be lowercase, kebab-case.
- Verify `hsoa-microservice-{name}/` does not already exist at the repo root.
- If creating API package, verify `hsoa-api-{name}/` does not already exist.

### 3. Determine port numbers

Read the root `package.json` to find existing microservice port assignments.
- Microservices use ports in the **3100-3199** range.
- Debug ports are in the **9231+** range.
- Pick the next available port and debug port.

### 4. Create the API package (if selected)

Create the directory structure shown in template.md under "API Package Files".

For each file, read the corresponding section in [template.md](template.md) and create the file with that content.

**Substitutions:**
- `{name}` -> the service name
- `{PascalName}` -> PascalCase version

### 5. Create the microservice

Create the directory structure shown in template.md under "Microservice Files".

For each file, read the corresponding section in [template.md](template.md) and create the file with that content.

**Substitutions:**
- `{name}` -> the service name
- `{port}` -> the chosen port number
- `{debugPort}` -> the chosen debug port number

**Conditional logic:**
- **package.json**: If API package was NOT created, remove the `"@hsoa/hsoa-api-{name}": "workspace:*"` dependency.
- **tsconfig.json**: If API package was created, include the `"@hsoa/hsoa-api-{name}"` path entry. Otherwise omit it.
- **src/db/migrations/**: Create as an empty directory (`mkdir -p`).

### 6. Add database schema

Add the new schema to `docker/init-schemas.sql`:
```sql
CREATE SCHEMA IF NOT EXISTS {name};
GRANT ALL PRIVILEGES ON SCHEMA {name} TO admin;
```

### 7. Update root package.json

Add these scripts:
```json
"dev:{name}": "pnpm --filter hsoa-microservice-{name} run start:dev",
"debug:{name}": "pnpm --filter hsoa-microservice-{name} run start:debug",
"migrate:{name}": "pnpm --filter hsoa-microservice-{name} run migration:run"
```

### 8. Install dependencies

Run `pnpm install` from the repo root.

### 9. Verify builds

Build the projects to confirm they compile:
- If API package was created: `pnpm --filter @hsoa/hsoa-api-{name} run build`
- Then: `pnpm --filter hsoa-microservice-{name} run build`

### 10. Summary

After completing all steps, print a summary:
- Microservice name and path
- Package name: `hsoa-microservice-{name}`
- Port: `{port}`, Debug port: `{debugPort}`, DB schema: `{name}`
- Dev command: `pnpm dev:{name}`
- If API package was created:
  - API package name: `@hsoa/hsoa-api-{name}`
  - API package path
- Remind user to:
  - Add the database schema to `@hsoa/hsoa-library-config` if not already registered
  - Add the service port to `@hsoa/hsoa-library-config` if not already registered
  - Register the service URL env vars in `turbo.json` under the `build` task `env` array
  - Create the first migration after adding entities: `npm run typeorm -- migration:generate ./src/db/migrations/BLD-###-description -d ./src/db/data-source.ts`
  - If API package was created, add HTTP clients and operations interfaces as features are built
