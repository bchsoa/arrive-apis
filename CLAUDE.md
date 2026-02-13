# CLAUDE.md - Arrive APIs

## Project Overview

NestJS microservices monorepo using pnpm workspaces, TypeORM, and PostgreSQL (multi-schema).
Appservices are client-facing; microservices contain business logic and database access.
API packages define contracts (interfaces, models, HTTP clients) between services.

## Architecture Rules

### Service Communication Flow

```
Client → Appservice → API Package HTTP Client → Microservice Controller → Service → Entity → Converter → Model/DTO
```

- Appservices call microservices via HTTP clients from API packages (`@hsoa/hsoa-api-*`)
- Microservice controllers implement API operations interfaces from their API package
- Never hardcode service URLs — use `getServiceUrl()` from `@hsoa/hsoa-library-config`

### Module Directory Structure

```
src/modules/{feature}/
├── {feature}.controller.ts
├── {feature}.service.ts
├── {feature}.module.ts
├── entities/           # TypeORM entities (plural)
├── converters/         # Entity → Model converters (plural)
└── models/             # DTOs if not in API package (plural)
```

## Code Conventions

### Converters

Converters are **`@Injectable()` NestJS classes** injected into services via constructor DI:

```typescript
// converters/company.converter.ts
import { Injectable } from '@nestjs/common';

@Injectable()
export class CompanyConverter {
  convertToModel(input: CompanyEntity): Company {
    const { parent: entityParent, companyLicenses, ...rest } = input;
    // ... transform fields
    return { parent: parentCompany, activeLicense, ...rest };
  }

  convertManyToModels(input: CompanyEntity[]): Company[] {
    return input.map((e) => this.convertToModel(e));
  }
}
```

- **Class naming:** `{Entity}Converter` (e.g., `CompanyConverter`, `DocumentConverter`)
- **Method naming:** `convertToModel` (singular), `convertManyToModels` (plural), `convertToEntity` (reverse)
- **Module wiring:** Add converter to `providers` array in the module. Export it if consumed by other modules.
- **Testing:** In unit tests, mock converters with pass-through implementations:
  ```typescript
  {
    provide: CompanyConverter,
    useValue: {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-return
      convertToModel: jest.fn().mockImplementation((entity) => entity),
      // eslint-disable-next-line @typescript-eslint/no-unsafe-return
      convertManyToModels: jest.fn().mockImplementation((entities) => entities),
    },
  },
  ```
  In integration tests, provide the real converter class.

### Error Handling

Use `getErrorMessage()` from `@hsoa/hsoa-library-commons` in catch blocks:

```typescript
import { getErrorMessage } from '@hsoa/hsoa-library-commons';

try {
  // ...
} catch (error: unknown) {
  this.logger.error(
    `Failed to create agreement: ${getErrorMessage(error)}`,
    error instanceof Error ? error.stack : undefined,
    MyService.name,
  );
  throw error;
}
```

### Controllers

- Controllers implement the API operations interface from the corresponding API package. Controllers only handle http context, all business logic should sit inside the respective service.
- Appservice controllers use `@UseGuards(JwtAuthGuard)` from `@hsoa/hsoa-library-auth`
- POST endpoints use `@UseInterceptors(LocationHeaderInterceptor)` and return 201 + Location header (return only `{ id }`)
- Controllers should NOT access repositories directly — delegate to services

### Entities

- Extend `BaseEntity` from `@hsoa/hsoa-library-commons` (provides `id`, `createdAt`, `updatedAt`)
- Never expose entities directly from controllers — always use converters

### Logging

- Use `LoggerService` from `@hsoa/hsoa-library-logging`
- Always pass context as the last argument: `this.logger.log('message', MyService.name)`
- Mock `LoggerService` in all test modules (see Testing section)

## Database Rules

- **Never** use `synchronize: true` — always use migrations
- Migration naming: `BLD-###-short-description` (matches JIRA ticket)
- Generate migrations via TypeORM CLI, don't hand-write them:
  ```bash
  npm run typeorm -- migration:generate ./src/db/migrations/BLD-###-description -d ./src/db/data-source.ts
  ```

## Testing Rules

### Unit Tests

Mock `LoggerService` in every test module:

```typescript
const mockLoggerService = {
  log: jest.fn(),
  info: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
  debug: jest.fn(),
  verbose: jest.fn(),
} as any;

const module = await Test.createTestingModule({
  providers: [
    MyService,
    { provide: LoggerService, useValue: mockLoggerService },
  ],
}).compile();
```

### Integration Tests

Use Testcontainers for PostgreSQL integration tests.

## Don'ts

- Don't expose entities directly from controllers (use converters)
- Don't hardcode service URLs (use `getServiceUrl()` from `@hsoa/hsoa-library-config`)
- Don't access repositories from controllers (use services)
- Don't commit `.env` files or secrets
- Don't use `synchronize: true` in TypeORM config
- Don't hand-write migrations (generate them)
- Don't return full resources from POST endpoints (return `{ id }` + Location header)
- Don't use different package versions across services (use pnpm catalogs)

## Key Libraries

| Library | Import | Purpose |
|---------|--------|---------|
| `@hsoa/hsoa-library-commons` | `BaseEntity`, `LocationHeaderInterceptor`, `getErrorMessage` | Base classes and utilities |
| `@hsoa/hsoa-library-auth` | `JwtAuthGuard`, `AuthContextService` | JWT authentication |
| `@hsoa/hsoa-library-config` | `getServiceUrl()`, `getDatabaseConfig()`, `getCognito()` | Centralized configuration |
| `@hsoa/hsoa-library-logging` | `LoggerService` | Structured logging |
| `@hsoa/hsoa-library-storage` | `StorageService` | S3 file storage |

## Build & Run

```bash
pnpm build:all          # Build everything
pnpm test:all           # Run all tests
pnpm lint:all           # Lint everything
pnpm start:local        # Start full local stack
pnpm migrate:all        # Run all migrations
```
