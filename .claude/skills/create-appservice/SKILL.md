---
name: create-appservice
description: Scaffold a new hsoa-appservice-* (and optionally hsoa-api-*) client-facing application in the monorepo
argument-hint: [service-name]
disable-model-invocation: true
---

# Create Appservice Project

Scaffold a new `hsoa-appservice-$ARGUMENTS` client-facing application in this monorepo, and optionally its companion `hsoa-api-$ARGUMENTS` package.

**The service name is: `$ARGUMENTS`** (just the short name, e.g. "admin", not the full package name)

If no argument was provided (i.e. `$ARGUMENTS` is empty), ask the user for a service name before proceeding.

## File templates

All file contents are defined in [template.md](template.md). Reference it for every file you create.

## Steps

### 1. Ask about API package

Use the `AskUserQuestion` tool to ask:

> Should an API package (`hsoa-api-{name}`) be created alongside the appservice?

Options:
- **Yes (Recommended)** - Creates both `hsoa-appservice-{name}` and `hsoa-api-{name}` with the appservice depending on the API package
- **No** - Creates only `hsoa-appservice-{name}`

### 2. Validate

- The name must be lowercase, kebab-case, and not already exist as a directory.
- Verify `hsoa-appservice-{name}/` does not already exist at the repo root.
- If creating API package, verify `hsoa-api-{name}/` does not already exist.

### 3. Determine port numbers

Read the root `package.json` to find existing appservice port assignments (look at `start:debug` scripts for debug ports).
- Appservices use ports in the **3000-3099** range.
- Debug ports are in the **9229+** range.
- Pick the next available port and debug port.

### 4. Create the API package (if selected)

Create the directory structure shown in template.md under "API Package Files".

For each file, read the corresponding section in [template.md](template.md) and create the file with that content.

**Substitutions:**
- `{name}` -> the service name
- `{PascalName}` -> PascalCase version

### 5. Create the appservice

Create the directory structure:

```
hsoa-appservice-{name}/
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   └── modules/
├── test/
│   └── jest-e2e.json
├── .env
├── .gitignore
├── .prettierrc
├── eslint.config.mjs
├── nest-cli.json
├── package.json
├── tsconfig.json
└── tsconfig.build.json
```

For each file, read the corresponding section in [template.md](template.md) under "Appservice Files" and create the file with that content.

**Substitutions to apply in every file:**
- `{name}` -> the service name (e.g. `admin`)
- `{port}` -> the chosen port number
- `{debugPort}` -> the chosen debug port number

**Conditional logic:**
- **package.json**: If API package was created, add `"@hsoa/hsoa-api-{name}": "workspace:*"` to dependencies.
- **tsconfig.json**: If API package was created, include the `"@hsoa/hsoa-api-{name}"` path entry. Otherwise omit paths.

### 6. Update root package.json

Add these scripts to the root `package.json`:
```json
"dev:{name}": "pnpm --filter hsoa-appservice-{name} run start:dev",
"debug:{name}": "pnpm --filter hsoa-appservice-{name} run start:debug"
```

### 7. Install dependencies

Run `pnpm install` from the repo root.

### 8. Verify builds

Build the projects to confirm they compile:
- If API package was created: `pnpm --filter @hsoa/hsoa-api-{name} run build`
- Then: `pnpm --filter hsoa-appservice-{name} run build`

### 9. Summary

After completing all steps, print a summary:
- Service name and path
- Package name (`hsoa-appservice-{name}`)
- Port: `{port}`, Debug port: `{debugPort}`
- Dev command: `pnpm dev:{name}`
- If API package was created:
  - API package name: `@hsoa/hsoa-api-{name}`
  - API package path
- Remind user to:
  - Add additional API package dependencies as needed (e.g. `"@hsoa/hsoa-api-{x}": "workspace:*"`)
  - Add tsconfig `paths` entries for those dependencies
  - Add `moduleNameMapper` entries in jest config for workspace packages
  - Add the service port to `@hsoa/hsoa-library-config` if not already registered
  - If API package was created, add HTTP clients and operations interfaces as features are built
