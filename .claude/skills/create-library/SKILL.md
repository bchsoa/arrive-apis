---
name: create-library
description: Scaffold a new hsoa-library-* shared library project in the monorepo
argument-hint: [library-name]
disable-model-invocation: true
---

# Create Library Project

Scaffold a new `hsoa-library-$ARGUMENTS` shared library in this monorepo.

**The library name is: `$ARGUMENTS`** (just the short name, e.g. "notifications", not the full package name)

If no argument was provided (i.e. `$ARGUMENTS` is empty), ask the user for a library name before proceeding.

## File templates

All file contents are defined in [template.md](template.md). Reference it for every file you create.

## Steps

### 1. Validate

- The name must be lowercase, kebab-case, and not already exist as a directory.
- Verify `hsoa-library-{name}/` does not already exist at the repo root.

### 2. Create directory structure

```
hsoa-library-{name}/
├── src/
│   ├── index.ts
│   └── {name}.module.ts
├── test/
│   └── jest-e2e.json
├── .gitignore
├── .prettierrc
├── eslint.config.mjs
├── nest-cli.json
├── package.json
├── tsconfig.json
└── tsconfig.build.json
```

### 3. Create files

For each file in the structure above, read the corresponding section in [template.md](template.md) and create the file with that content.

**Substitutions to apply in every file:**
- `{name}` -> the library name (e.g. `notifications`)
- `{PascalName}` -> PascalCase version (e.g. `Notifications`)

### 4. Install dependencies

Run `pnpm install` from the repo root.

### 5. Verify build

Run `pnpm --filter @hsoa/hsoa-library-{name} run build` to confirm it compiles.

### 6. Summary

After completing all steps, print a summary:
- Library name and path
- Package name (`@hsoa/hsoa-library-{name}`)
- Remind user to:
  - Add exports to `src/index.ts` as they add modules
  - Add the library as a workspace dependency in consuming packages: `"@hsoa/hsoa-library-{name}": "workspace:*"`
