# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository Overview

This is a monorepo containing the backend services for the [Arrive](https://hsoa.atlassian.net/wiki/spaces/IVE/pages/2523138/Welcome+to+HSOA+Product+Engineering) application. It uses a microservices architecture built with NestJS and TypeScript.

### Project Types

The repository contains four types of projects, each with a distinct role:

1. **Appservices** (e.g., `hsoa-appservice-arrive`): Client-facing NestJS applications that serve specific client applications. These are exposed via accessible domains/IPs.

2. **Microservices** (e.g., `hsoa-microservice-brokerage`): Backend NestJS applications representing thin slices of business logic, designed to scale independently. These services own their own databases.

3. **APIs** (e.g., `hsoa-api-brokerage`): Companion projects to microservices that provide:
   - Interfaces/contracts for service operations
   - Models/DTOs for data transformation
   - HTTP clients for inter-service communication
   - APIs are consumed by other services to communicate with their associated microservice

4. **Libraries** (e.g., `hsoa-library-commons`): Shared utility code and common functionality used across services.

### Inter-Service Communication

Services communicate through HTTP clients provided by API packages. For example:
- If `hsoa-appservice-arrive` needs to call `hsoa-microservice-brokerage`, it imports and uses the client from `@hsoa/hsoa-api-brokerage`
- API packages are referenced as local file dependencies in package.json: `"@hsoa/hsoa-api-brokerage": "file:../hsoa-api-brokerage"`

### Architecture Patterns

**Microservice/Appservice Structure:**
- `/src/modules/` - Feature modules (e.g., `companies`, `agreements`)
- Each module contains:
  - `*.controller.ts` - HTTP endpoints
  - `*.service.ts` - Business logic
  - `*.module.ts` - Module definition
  - `entities/` - TypeORM entities (microservices only)
  - `converters/` - Entity-to-model converters
  - `models/` - DTOs and domain models
- `/src/config/` - Configuration (microservices)
- `/src/db/` - Database setup and migrations (microservices)
  - `data-source.ts` - TypeORM DataSource configuration
  - `migrations/` - Migration files

**API Structure:**
- `/src/api/` - Operation interfaces and models by feature
- `/src/http/` - HTTP client implementations

**Controllers implement operations interfaces** from their corresponding API packages to ensure type safety and contract adherence.

## Development Commands

All commands should be run from the specific service directory (e.g., `cd hsoa-microservice-brokerage`).

### Building and Running

```bash
# Build a service
npm run build

# Start in development mode (with hot reload)
npm run start:dev

# Start in debug mode
npm run start:debug

# Start in production mode
npm run start:prod
```

### Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:cov

# Run a single test file
npm test -- path/to/test.spec.ts

# Debug tests
npm run test:debug

# Run e2e tests
npm run test:e2e
```

### Code Quality

```bash
# Run linting (with auto-fix)
npm run lint

# Format code
npm run format
```

## Database Migrations (Microservices/Appservices)

Each service with a database has its own migration path. TypeORM is used for database management.

### Configuration

- Migration files: `/src/db/migrations/`
- DataSource definition: `/src/db/data-source.ts`
- The `typeorm` script is available in package.json: `"typeorm": "ts-node -r tsconfig-paths/register ./node_modules/typeorm/cli.js"`

### Generating Migrations

After creating or modifying TypeORM entities, generate a migration:

```bash
npm run typeorm -- migration:generate ./src/db/migrations/<name> -d ./src/db/data-source.ts
```

**Migration Naming:**
- Pre-production: Use single file named `db-init`
- Post-production: Use pattern `<JIRA-##>-<short-desc>` (e.g., `BLD-345-company-columns`)

### Running Migrations

Execute pending migrations:

```bash
npm run typeorm -- migration:run -d ./src/db/data-source.ts
```

**Note:** TypeORM creates a `migrations` table to track executed migrations. To re-run a migration during development, delete the corresponding row from this table or drop the entire table.

### Adding Entities to DataSource

When creating new entities, add them to the `entities` array in `/src/db/data-source.ts`:

```typescript
entities: [CompanyEntity, NewEntity],
```

## Environment Configuration

Services use environment variables loaded via `@nestjs/config` and `dotenv`. Configuration files follow this pattern:
- `/src/config/configuration.ts` - Exports configuration object with typed environment variables
- Typical variables include service port, database connection details

## Creating New Projects

### Naming Conventions

- Appservices: `hsoa-appservice-<name>`
- Microservices: `hsoa-microservice-<name>`
- APIs: `hsoa-api-<name>` (name should match associated service)
- Libraries: `hsoa-library-<name>`

### Workflow

1. **Generate the NestJS project:**
   ```bash
   nest new <project-name>
   ```

2. **Remove the `.git` folder:**
   ```bash
   rm -rf <project-name>/.git
   ```

3. **Replace package.json with the appropriate template:**

   Copy the template from `/templates/` based on project type:
   - `api-package.json` → for API projects
   - `appservice-package.json` → for appservice projects
   - `microservice-package.json` → for microservice projects
   - `library-package.json` → for library projects

   ```bash
   cp templates/<type>-package.json <project-name>/package.json
   ```

4. **Copy tsconfig.typeorm.json (for microservices/appservices only):**

   ```bash
   cp templates/tsconfig.typeorm.json.tpl <project-name>/tsconfig.typeorm.json
   ```

5. **Set up database configuration (for microservices/appservices only):**

   Create the database configuration directory and files:
   ```bash
   mkdir -p <project-name>/src/config
   mkdir -p <project-name>/src/db/migrations
   cp templates/configuration.ts.tpl <project-name>/src/config/configuration.ts
   cp templates/data-source.ts.tpl <project-name>/src/db/data-source.ts
   ```

   Update `configuration.ts`:
   - Replace `[SCHEMA_NAME]` with your schema name (e.g., `auth`, `brokerage`)

   Add your schema to `/docker/init-schemas.sql`:
   ```sql
   CREATE SCHEMA IF NOT EXISTS [SCHEMA_NAME];
   GRANT ALL PRIVILEGES ON SCHEMA [SCHEMA_NAME] TO admin;
   ```

6. **Copy .env template (for microservices/appservices only):**

   Copy the appropriate .env template and set the port number:
   ```bash
   # For appservices (ports 3000-3099)
   cp templates/appservice.env.tpl <project-name>/.env

   # For microservices (ports 3100-3199)
   cp templates/microservice.env.tpl <project-name>/.env
   ```

   Edit the `.env` file and set `PORT` to the next available port number:
   - Check the README.md for current port assignments
   - Appservices: Use next available port in 3000-3099 range
   - Microservices: Use next available port in 3100-3199 range

   **Important:** Update the README.md port assignments table and add a dev script to root package.json:
   ```json
   "dev:<service-name>": "pnpm --filter <project-name> run start:dev"
   ```

7. **Update the package.json name field:**

   Replace `[NAME]` placeholder in the `name` field with your project name.

   For microservices, also update the API workspace reference:
   ```json
   "@hsoa/hsoa-api-[NAME]": "workspace:*"
   ```

8. **Install dependencies:**
   ```bash
   cd <project-name>
   pnpm install
   ```

### Template Benefits

The templates in `/templates/` are pre-configured with:
- pnpm catalog references for all dependencies
- Correct dependency sets for each project type
- Standard scripts and configurations
- Proper naming patterns
- Auto-loading entity pattern in `data-source.ts` (no need to manually import entities)
- TypeORM CLI configuration for proper module resolution
- Database schema configuration for multi-tenant database setup

This ensures all projects use centralized version management through pnpm catalogs and follow consistent patterns.

## Key Architectural Decisions

1. **Separation of Concerns**: API packages separate interface contracts from implementation, enabling loose coupling between services.

2. **Local Package Dependencies**: API and library packages are referenced as file dependencies to enable local development without publishing to a package registry.

3. **Converters Pattern**: Microservices use converter classes to transform TypeORM entities into models/DTOs, protecting sensitive data and controlling data flow.

4. **Per-Service Databases**: Each microservice owns its database, following microservices best practices for data isolation and independent scaling.

5. **Location Header Pattern**: POST endpoints that create resources return 201 status with a `Location` header containing the resource URL, not the resource body.
