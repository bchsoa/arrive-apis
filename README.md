# Backend services for [Arrive](https://hsoa.atlassian.net/wiki/spaces/IVE/pages/2523138/Welcome+to+HSOA+Product+Engineering)

The backend services consist of a combination of Microservices, Libraries, and APIs

### Microservices
Microservices are divided up into two categories:
- Appservices - These are traditional NestJS applications where each one is associated with a client app directly. 
For example, `hsoa-appservice-arrive`. Appservices are exposed via an accessible domain / IP for clients to interact with.
- Microservices - These are traditional NestJS applications in a traditional microservice architecture in that each one is a 
thin slice of the business that is able to scale independently of other services.

### APIs
API projects are directly related to their specific service and provide the following:
- Interfaces - used to provide contracts and abstraction for the related services objects
- Models/DTO's - used to transform entity data into consumable and deliverable data objects. This allows us to control
what data is exposed from the database (or external service) and protect sensitive data as well as control the flow of data.
- HTTP Clients - Each API will provide an HTTP Client that can be consumed by any other service to interact with any othe service.
This prevents the need to create custom HTTP clients throughout all the services. For example, if the `consumer` service needed to
talk to the `brokerage` service, the `consumer` service would use the `hsoa-api-brokerage` module to access the HTTP Client.

### Libraries
Library projects are common and/or utility projects that contain shared application code with any/all services.

### Naming Conventions
- Appservices - `hsoa-appservice-<name>`
- Microservices - `hsoa-microservice-<name>`
- APIs - `hsao-api-<name>` - `<name>` should match the Service it is associated to.
- Libraries - `hsoa-library-name`

Once the NestJS CLI is installed, run `nest new <project-name>` to generate a new project. 

> [!! IMPORTANT !!] - Remove the `.git` folder from the newly created project 

_We need to spend some time deciding if this is necessary for Library projects or if they just need to be Node projects_

#### Common Packages
For the services, these are packages that will be necessary in addition to what NestJS pre-installs
- `class-validator`
- `class-transformer`
- `@nestjs/typeorm`
- `typeorm`
- `pg`

For the APIs, these are the packages that will be necessary in addition to what NestJS pre-installs
- `class-validator`
- `class-transformer`
- `@nestjs/axios`
- `@nestjs/swagger`

## Managing Dependencies with pnpm Catalogs

This monorepo uses [pnpm catalogs](https://pnpm.io/catalogs) to centralize dependency version management across all projects. Dependencies are defined once in `pnpm-workspace.yaml` and referenced in individual `package.json` files.

### Adding a New Catalog Dependency

There is no automatic command to update the catalog. You must manually edit `pnpm-workspace.yaml`:

**1. Add the dependency to the appropriate catalog in `pnpm-workspace.yaml`:**

```yaml
catalogs:
  # For dependencies used by ALL projects
  default:
    '@nestjs/common': ^11.0.1
    moment: ^2.30.1  # <-- Add new dependency here

  # For microservice-specific dependencies
  microservice:
    '@nestjs/typeorm': ^11.0.0
    moment: ^2.30.1  # <-- Or add here if microservice-only

  # For appservice-specific dependencies
  appservice:
    '@nestjs/config': ^4.0.2

  # For API project dependencies
  api:
    '@nestjs/axios': ^4.0.1

  # For development dependencies (used across all projects)
  dev:
    '@nestjs/cli': ^11.0.0
```

**2. Reference the catalog in individual `package.json` files:**

```json
{
  "dependencies": {
    "@nestjs/common": "catalog:",           // From default catalog
    "moment": "catalog:",                    // From default catalog
    "typeorm": "catalog:microservice"        // From microservice catalog
  },
  "devDependencies": {
    "@nestjs/cli": "catalog:dev"             // From dev catalog
  }
}
```

**3. Install dependencies:**

```bash
pnpm install
```

### Catalog Reference Guide

- **`catalog:`** → References the `default` catalog
- **`catalog:microservice`** → References the `microservice` catalog
- **`catalog:appservice`** → References the `appservice` catalog
- **`catalog:api`** → References the `api` catalog
- **`catalog:dev`** → References the `dev` catalog

### Benefits of Catalogs

- **Single source of truth** for dependency versions
- **Consistency** across all projects
- **Easier maintenance** when updating versions
- **No version drift** between projects

### Database Migration Strategy
We are using [TypeORM](https://typeorm.io/docs). It comes with a cli migration tool. Each service (microservice/appservice)
will need to provide its own migration path as each service has its own database.

- Migration files for every project should be located in `/src/db/migrations`
- The data source definition should be located in `/src/db` and should be named `data-source.ts.tpl`
- Each service's `package.json` includes a `typeorm` script: `"typeorm": "ts-node -r tsconfig-paths/register ./node_modules/typeorm/cli.js"`

#### Generating a Migration File

Migrations must be generated per-service since they're based on entity changes in that specific service.

**From the root directory:**
```bash
pnpm --filter hsoa-microservice-<name> typeorm -- migration:generate ./src/db/migrations/<migration-name> -d ./src/db/data-source.ts.tpl
```

**From within the service directory:**
```bash
cd hsoa-microservice-<name>
npm run typeorm -- migration:generate ./src/db/migrations/<migration-name> -d ./src/db/data-source.ts.tpl
```

To generate a migration script, execute the following:
`npm run typeorm -- migration:generate ./src/db/migrations/<name> -d ./src/db/data-source.ts`
**Migration Naming Rules:**
- If the service has not been promoted to production yet, use one migration file called `db-init`
- After the first promotion to production, use this pattern: `<JIRA-##>-<short-desc>` (e.g., `BLD-345-company-columns`)

#### Running Migrations

**Run migrations for all services from root:**
```bash
pnpm migrate:all              # Run migrations for all microservices and appservices
pnpm migrate:microservices    # Run migrations for microservices only
pnpm migrate:appservices      # Run migrations for appservices only
```

` npm run typeorm -- migration:run -d ./src/db/data-source.ts`

**Run migrations from within a service directory:**
```bash
cd hsoa-microservice-<name>
npm run typeorm -- migration:run -d ./src/db/data-source.ts.tpl
```

_Note: TypeORM creates a `migrations` table in the database to track executed migrations. To re-run a migration during development,
delete the corresponding row from this table or drop the entire table._

## Development Environment

### Port Assignments

Each service runs on a dedicated port to avoid conflicts when running multiple services simultaneously:

| Service | Port | Command |
|---------|------|---------|
| hsoa-appservice-arrive | 3000 | `pnpm dev:arrive` |
| hsoa-appservice-auth | 3001 | `pnpm dev:auth` |
| hsoa-microservice-brokerage | 3100 | `pnpm dev:brokerage` |
| hsoa-microservice-consumer | 3101 | `pnpm dev:consumer` |

Port configurations are stored in each service's `.env` file. When creating a new service, copy the appropriate `.env.tpl` template from the `templates/` directory.

### Starting Services in Development Mode

**Start all services:**
```bash
pnpm dev:all
```

**Start all appservices:**
```bash
pnpm dev:appservices
```

**Start all microservices:**
```bash
pnpm dev:microservices
```

**Start individual services:**
```bash
pnpm dev:arrive      # Start appservice-arrive on port 3000
pnpm dev:auth        # Start appservice-auth on port 3001
pnpm dev:brokerage   # Start microservice-brokerage on port 3100
pnpm dev:consumer    # Start microservice-consumer on port 3101
```

**Start specific services together:**

To start auth and brokerage together:
```bash
pnpm --filter hsoa-appservice-auth --filter hsoa-microservice-brokerage --parallel run start:dev
```

Or use multiple terminals:
```bash
# Terminal 1
pnpm dev:auth

# Terminal 2
pnpm dev:brokerage
```

#### Notes
- If Grafana is running on the machine, npm run commands must specify PORT=3001
` PORT=3001 npm run start:dev `

### Unit Test Setup
- in the eslint.config.mjs file, add these rules:
  'no-unused-vars': 'warn',
  'no-undef': 'warn',
- "tsconfig-paths-jest" needs to be added to the package.json dependencies
- package.json needs to have this added to the jest section to handle @ghsoa path aliases to local src files and imports statements in modules

`
    "transform": {
      "^.+\\.(t|j)s$": ["ts-jest", {
        "useESM": true,
        "tsconfig": "tsconfig.json"
      }]
    },
    "extensionsToTreatAsEsm": [".ts"],
    "moduleNameMapper": {
      "^@hsoa/(.*)$": "<rootDir>/../$1/src" //(may not work - hardwiring worked: "@hsoa/hsoa-api-consumer": "../hsoa-api-consumer/src")
    },
`