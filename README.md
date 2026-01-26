### Application URLS
- dev: https://agent-new.dev.arrivehome.net/
- test: https://agent-test.arrivehome.net/
- stage: https://agent.stage.arrivehome.net/

### DB Access to non-local environments

DB access is via VPN and you can request that from Yev.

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

## Configuration Management

All services use the centralized **`hsoa-library-config`** package for configuration. This provides:

- **Type-safe configuration** with Zod schema validation
- **Lazy-loading** of optional features (services only need env vars they actually use)
- **Fail-fast behavior** with clear error messages for missing required config
- **Single source of truth** for all environment configuration

### Configuration Library (`hsoa-library-config`)

The configuration library provides:

- `ConfigService` - Main service with typed getters
- `getCognito()` - Cognito/AWS authentication config (lazy-loaded)
- `getDatabaseConfig(serviceName)` - Database connection config (lazy-loaded)
- `getDocuSignConfig(serviceName)` - DocuSign integration config (lazy-loaded)
- `getServiceUrl(name)` - Service URL by name
- `getServicePort(name)` - Service port by name
- `getEnvironment()` - Current environment (development/staging/production)

### Lazy-Loading Pattern

Configuration is **lazy-loaded** by feature, meaning services only need environment variables for features they use:

- **Cognito variables** are only required if the service uses `@hsoa/hsoa-library-auth`
- **Database variables** are only required if the service uses TypeORM
- **DocuSign variables** are only required if the service uses DocuSign integration

This allows microservices without authentication to run **without Cognito env vars**, and services without databases to run **without database env vars**.

### Environment Variable Requirements

Each service has a `.env.example` file documenting which variables are required:

#### Services Requiring Cognito (JWT Authentication):
- `hsoa-appservice-arrive` - Uses `@hsoa/hsoa-library-auth`
- `hsoa-appservice-auth` - Provides authentication

#### Services NOT Requiring Cognito:
- `hsoa-microservice-brokerage` - No authentication
- `hsoa-microservice-consumer` - No authentication
- `hsoa-microservice-documents` - No authentication
- `hsoa-microservice-messaging` - No authentication

### Setting Up Environment Variables

1. **Copy the `.env.example` file** in each service directory to `.env`:
   ```bash
   cd hsoa-microservice-brokerage
   cp .env.example .env
   ```

2. **Fill in required values** based on the service's needs (check the comments in `.env.example`)

3. **Services will fail at startup** with clear error messages if required config is missing:
   ```
   Error: Environment variable COGNITO_USER_POOL_ID is required
     at ConfigService.getCognito()
   ```

### Configuration Documentation

For detailed information about the configuration system, see:
- **`hsoa-library-config/LAZY_LOADING.md`** - Lazy-loading implementation details
- **Each service's `.env.example`** - Service-specific environment variable documentation

### Naming Conventions
- Appservices - `hsoa-appservice-<name>`
- Microservices - `hsoa-microservice-<name>`
- APIs - `hsao-api-<name>` - `<name>` should match the Service it is associated to.
- Libraries - `hsoa-library-name`

Once the NestJS CLI is installed, run `nest new <project-name>` to generate a new project. 

> [!! IMPORTANT !!] - Remove the `.git` folder from the newly created project 

_We need to spend some time deciding if this is necessary for Library projects or if they just need to be Node projects_

#### Common Packages

**For all services (appservices and microservices):**
- `@hsoa/hsoa-library-config` - Centralized configuration management (replaces `@nestjs/config`)
- `class-validator` - DTO validation
- `class-transformer` - Object transformation

**For services with databases (most microservices and some appservices):**
- `@nestjs/typeorm` - NestJS TypeORM integration
- `typeorm` - ORM for database operations
- `pg` - PostgreSQL driver
- `typeorm-naming-strategies` - Snake case naming strategy

**For services with authentication:**
- `@hsoa/hsoa-library-auth` - Shared authentication utilities (includes JWT strategy)

**For APIs:**
- `class-validator` - DTO validation
- `class-transformer` - Object transformation
- `@nestjs/axios` - HTTP client for inter-service communication
- `@nestjs/swagger` - API documentation (optional)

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
    # Note: Use @hsoa/hsoa-library-config instead of @nestjs/config
    '@nestjs/swagger': ^8.0.0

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

## Build System with Turborepo

This monorepo uses [Turborepo](https://turbo.build) for intelligent build caching and task orchestration. Turborepo dramatically speeds up builds by only rebuilding what has changed and caching everything else.

### How It Works

**First build:**
```bash
pnpm build:all
# Builds all 15 packages → ~12 seconds
```

**Subsequent builds (no changes):**
```bash
pnpm build:all
# Uses cache → ~311ms (FULL TURBO - 40x faster!)
```

**After changing a file:**
- Only rebuilds the changed package + its dependents
- Other packages use cache
- Significantly faster than rebuilding everything

### Available Commands

All build, test, and lint commands now use Turborepo for intelligent caching:

```bash
# Build commands
pnpm build:all              # Build all packages (with caching)
pnpm build:appservices      # Build only appservices
pnpm build:microservices    # Build only microservices

# Test commands
pnpm test:all               # Run tests in all packages (with caching)

# Lint commands
pnpm lint:all               # Lint all packages (with caching)
pnpm lint:all:quiet         # Lint with minimal output
```

### Advanced Turborepo Usage

**Force a rebuild (skip cache):**
```bash
turbo run build --force
```

**Build only packages that changed since last commit:**
```bash
turbo run build --filter='[HEAD^1]'
```

**Build a specific package and its dependencies:**
```bash
turbo run build --filter=hsoa-microservice-brokerage
```

**See what Turborepo would cache (dry run):**
```bash
turbo run build --dry-run
```

**Clear Turborepo cache:**
```bash
rm -rf .turbo
```

### Configuration

Turborepo is configured in `turbo.json` at the root of the monorepo. The configuration defines:

- **Task dependencies** - e.g., `test` depends on `build`
- **Cacheable outputs** - e.g., `dist/**` directory
- **Persistent tasks** - e.g., `start:dev` (long-running processes)
- **Global dependencies** - Files that affect all packages (e.g., `tsconfig.json`)

### Cache Behavior

- **Local cache**: Stored in `.turbo` directory (gitignored)
- **Cache key**: Based on file hashes, dependencies, and task configuration
- **Cache miss**: Runs the task and caches the output
- **Cache hit**: Restores cached output instead of running the task

### Benefits

- ✅ **40x faster** builds when nothing changed
- ✅ **Incremental builds** - only rebuilds changed packages
- ✅ **Parallel execution** - runs independent tasks simultaneously
- ✅ **Dependency-aware** - knows correct build order
- ✅ **Works seamlessly** with CI/CD pipelines

### Database Migration Strategy
We are using [TypeORM](https://typeorm.io/docs). It comes with a cli migration tool. Each service (microservice/appservice)
will need to provide its own migration path as each service has its own database.

- Migration files for every project should be located in `/src/db/migrations`
- The data source definition should be located in `/src/db/data-source.ts`
- The data source uses `@hsoa/hsoa-library-config` for configuration (no separate config file needed)
- Each service's `package.json` includes a `typeorm` script: `"typeorm": "ts-node -r tsconfig-paths/register ./node_modules/typeorm/cli.js"`

#### Generating a Migration File

Migrations must be generated per-service since they're based on entity changes in that specific service.

**From the root directory:**
```bash
pnpm --filter hsoa-microservice-<name> typeorm -- migration:generate ./src/db/migrations/<migration-name> -d ./src/db/data-source.ts
```

**From within the service directory:**
```bash
cd hsoa-microservice-<name>
npm run typeorm -- migration:generate ./src/db/migrations/<migration-name> -d ./src/db/data-source.ts
```
**Migration Naming Rules:**
- If the service has not been promoted to production yet, use one migration file called `db-init`
- After the first promotion to production, use this pattern: `<JIRA-##>-<short-desc>` (e.g., `BLD-345-company-columns`)

#### Running Migrations

**Run migrations for all services from root:**
```bash
pnpm migrate:all              # Run migrations for all microservices and appservices (verbose output)
pnpm migrate:microservices    # Run migrations for microservices only (verbose output)
pnpm migrate:appservices      # Run migrations for appservices only (verbose output)
```

**Run migrations for a specific service from root:**
```bash
pnpm migrate:brokerage        # Run migrations for hsoa-microservice-brokerage
pnpm migrate:consumer         # Run migrations for hsoa-microservice-consumer
pnpm migrate:auth             # Run migrations for hsoa-appservice-auth
```

**Run migrations from within a service directory:**
```bash
cd hsoa-microservice-<name>
npm run typeorm -- migration:run -d ./src/db/data-source.ts
```

_Note: TypeORM creates a `migrations` table in the database to track executed migrations. To re-run a migration during development,
delete the corresponding row from this table or drop the entire table._

#### Troubleshooting Migrations

**Issue: pnpm migrate commands hide error output**

When running `pnpm migrate:all`, output from multiple workspaces can be aggregated, making it hard to see errors. Solutions:

1. **Use the individual service commands** which show full output:
   ```bash
   pnpm migrate:brokerage   # Full output for brokerage service only
   ```

2. **The migrate:all commands use `--stream` flag** to show real-time output from each service.

3. **Run migrations from within the service directory** for full verbose output:
   ```bash
   cd hsoa-microservice-brokerage
   npm run typeorm -- migration:run -d ./src/db/data-source.ts
   ```

**Issue: TypeORM migration fails with "type does not exist" for ENUMs**

**Problem:** TypeORM's `migration:generate` command sometimes fails to include `CREATE TYPE` statements for PostgreSQL ENUM types, especially in initial migrations. This results in errors like:

```
type "schema_name.table_column_enum" does not exist
```

**Solution:** Manually add the `CREATE TYPE` statements to your migration file before the tables that use them.

Example of a corrected migration:

```typescript
export class DbInit1234567890 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create enum types FIRST
    await queryRunner.query(`CREATE TYPE "schema"."table_status_enum" AS ENUM('PENDING', 'ACTIVE', 'CLOSED')`);

    // Then create tables that use them
    await queryRunner.query(`CREATE TABLE "table_name" (..., "status" "schema"."table_status_enum", ...)`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop tables first
    await queryRunner.query(`DROP TABLE "table_name"`);

    // Then drop enum types
    await queryRunner.query(`DROP TYPE "schema"."table_status_enum"`);
  }
}
```

**Steps to fix:**

1. Find the enum definition in your API package (e.g., `hsoa-api-brokerage/src/api/.../status.enum.ts`)
2. Add `CREATE TYPE` statement(s) at the beginning of the `up()` method
3. Add corresponding `DROP TYPE` statement(s) at the end of the `down()` method (in reverse order)
4. Ensure enum types are created before any tables that reference them
5. Ensure tables are dropped before their enum types in the `down()` method

## Development Environment

### Port Assignments

Each service runs on a dedicated port to avoid conflicts when running multiple services simultaneously:

| Service | Port | Command |
|---------|------|---------|
| hsoa-appservice-arrive | 3000 | `pnpm dev:arrive` |
| hsoa-appservice-auth | 3001 | `pnpm dev:auth` |
| hsoa-microservice-brokerage | 3100 | `pnpm dev:brokerage` |
| hsoa-microservice-consumer | 3101 | `pnpm dev:consumer` |

Port configurations are stored in each service's `.env` file. When creating a new service, copy the `.env.example` file to `.env` and fill in the required values for that service.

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

### Debugging Services

Each service has a dedicated debug port to allow debugging multiple services simultaneously.

#### Debug Port Assignments

| Service | Debug Port | Command |
|---------|------------|---------|
| hsoa-appservice-arrive | 9229 | `pnpm debug:arrive` |
| hsoa-appservice-auth | 9230 | `pnpm debug:auth` |
| hsoa-microservice-brokerage | 9231 | `pnpm debug:brokerage` |
| hsoa-microservice-consumer | 9232 | `pnpm debug:consumer` |

#### Starting Services in Debug Mode

**Start all services in debug mode:**
```bash
pnpm debug:all
```

**Start all appservices in debug mode:**
```bash
pnpm debug:appservices
```

**Start all microservices in debug mode:**
```bash
pnpm debug:microservices
```

**Start individual services in debug mode:**
```bash
pnpm debug:arrive      # Debug on port 9229
pnpm debug:auth        # Debug on port 9230
pnpm debug:brokerage   # Debug on port 9231
pnpm debug:consumer    # Debug on port 9232
```

#### Attaching IntelliJ IDEA Debugger

1. **Create a debug configuration:**
   - Go to **Run > Edit Configurations...**
   - Click **+** and select **Attach to Node.js/Chrome**
   - Configure:
     - **Name**: Give it a descriptive name (e.g., "Debug: Arrive")
     - **Host**: `localhost`
     - **Port**: The debug port for the service (e.g., `9229` for arrive)
   - Click **OK**

2. **Start debugging:**
   - Start the service in debug mode (e.g., `pnpm debug:arrive`)
   - Select your debug configuration from the dropdown
   - Click the **Debug** button (bug icon) or press `Shift+F9`
   - You should see "Debugger attached" in the terminal

3. **Debugging multiple services:**
   - Create a separate debug configuration for each service/port
   - Optionally, create a **Compound** run configuration:
     - Click **+** and select **Compound**
     - Add all your individual debug configurations
     - This allows attaching to multiple services with one click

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
