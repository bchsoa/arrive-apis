# E2E Multi-Service Testing Plan

## Overview

This plan outlines the implementation of end-to-end (e2e) tests that can orchestrate multiple services with testcontainers. This enables realistic testing scenarios where a single test can start necessary dependencies (e.g., appservice-arrive, appservice-auth, microservice-brokerage) and test complete workflows like `AgreementService.create()`.

## Current State

✅ **Already in place:**
- TestContainers v11.8.1 used in `hsoa-microservice-brokerage` and `hsoa-appservice-auth`
- Excellent integration test examples in brokerage microservice (transactions.service.integration.spec.ts)
- Standard jest e2e test structure across all services
- Well-defined port assignments (appservices: 3000-3099, microservices: 3100-3199)
- TypeORM migrations per service

## Architecture Overview

```
┌─────────────────────────────────────────────┐
│         E2E Test Orchestrator               │
│  (Manages lifecycle of all dependencies)    │
└──────────────┬──────────────────────────────┘
               │
       ┌───────┴───────────────────┐
       │                           │
       ▼                           ▼
┌─────────────────┐      ┌──────────────────┐
│  TestContainers │      │  Service Manager │
│   PostgreSQL    │◄─────┤  - Auth Service  │
│   (Port: 5433)  │      │  - Brokerage MS  │
└─────────────────┘      │  - Arrive AS     │
                         └──────────────────┘
```

## Implementation Plan

### Phase 1: Create Shared Test Infrastructure Library

**Goal:** Build reusable test utilities for service orchestration

**Location:** Create `hsoa-library-test-utils` package

**Components to create:**

1. **`ServiceTestManager` class**
   - Starts/stops NestJS services programmatically
   - Manages port allocation (avoids conflicts)
   - Handles service dependencies (starts in correct order)
   - Exposes service HTTP clients for testing

2. **`DatabaseTestManager` class**
   - Manages PostgreSQL testcontainer lifecycle
   - Creates schemas for multiple services
   - Runs migrations for each service's schema
   - Provides cleanup utilities

3. **`E2ETestHarness` class**
   - High-level orchestrator combining both managers
   - Configures environment variables for test context
   - Provides helper methods for common test operations
   - Handles graceful shutdown

**Files to create:**
```
hsoa-library-test-utils/
├── src/
│   ├── managers/
│   │   ├── service-test-manager.ts
│   │   ├── database-test-manager.ts
│   │   └── e2e-test-harness.ts
│   ├── types/
│   │   └── test-config.types.ts
│   └── index.ts
├── package.json (use library-package.json template)
└── tsconfig.json
```

### Phase 2: Configure Test Dependencies

**Update** `hsoa-library-test-utils/package.json`:
```json
{
  "dependencies": {
    "@nestjs/common": "catalog:nest",
    "@nestjs/core": "catalog:nest",
    "@nestjs/testing": "catalog:dev",
    "testcontainers": "^11.8.1",
    "@testcontainers/postgresql": "^11.8.1",
    "typeorm": "catalog:default"
  }
}
```

**Add to consuming services** (appservice-arrive, appservice-auth, microservice-brokerage):
```json
{
  "devDependencies": {
    "@hsoa/hsoa-library-test-utils": "workspace:*"
  }
}
```

### Phase 3: Implement ServiceTestManager

**Key features:**
```typescript
class ServiceTestManager {
  private services: Map<string, INestApplication> = new Map();

  async startService(config: ServiceConfig): Promise<INestApplication>
  async stopService(serviceName: string): Promise<void>
  async stopAllServices(): Promise<void>
  getServiceUrl(serviceName: string): string
  getServiceApp(serviceName: string): INestApplication
}

interface ServiceConfig {
  name: string;
  modulePath: string;  // Path to AppModule
  port: number;
  envOverrides?: Record<string, string>;
  dependencies?: string[];  // Services that must start first
}
```

**Features:**
- Uses dynamic imports to load service modules
- Creates test modules using `@nestjs/testing`
- Manages process.env overrides per service
- Ensures services start in dependency order
- Captures and logs service output

### Phase 4: Implement DatabaseTestManager

**Key features:**
```typescript
class DatabaseTestManager {
  private container: StartedPostgreSqlContainer;
  private dataSources: Map<string, DataSource> = new Map();

  async startContainer(): Promise<void>
  async createSchemaAndMigrate(config: SchemaConfig): Promise<void>
  async cleanDatabase(schema: string): Promise<void>
  async stopContainer(): Promise<void>
  getConnectionConfig(schema: string): DatabaseConfig
}

interface SchemaConfig {
  schema: string;
  migrationsPath: string;
  entitiesPattern: string;
}
```

**Features:**
- Starts single PostgreSQL container on dynamic port
- Creates multiple schemas (brokerage, auth, etc.)
- Runs TypeORM migrations for each schema
- Provides TRUNCATE helpers for test isolation
- Handles container cleanup

### Phase 5: Implement E2ETestHarness

**Key features:**
```typescript
class E2ETestHarness {
  constructor(config: HarnessConfig);

  async setup(): Promise<void>
  async teardown(): Promise<void>
  getService(name: string): INestApplication
  getDatabaseConfig(schema: string): DatabaseConfig
}

interface HarnessConfig {
  services: ServiceConfig[];
  schemas: SchemaConfig[];
  globalEnvOverrides?: Record<string, string>;
}
```

**Features:**
- One-line setup for complex test scenarios
- Automatic service dependency resolution
- Global environment configuration
- Comprehensive cleanup in teardown

### Phase 6: Create Example E2E Test

**Location:** `hsoa-appservice-arrive/test/agreements.e2e-spec.ts`

**Example structure:**
```typescript
import { E2ETestHarness } from '@hsoa/hsoa-library-test-utils';
import request from 'supertest';

describe('Agreement E2E Tests', () => {
  let harness: E2ETestHarness;

  beforeAll(async () => {
    harness = new E2ETestHarness({
      services: [
        {
          name: 'auth',
          modulePath: '../../hsoa-appservice-auth/src/app.module',
          port: 13001, // Test ports start at 13000
        },
        {
          name: 'brokerage',
          modulePath: '../../hsoa-microservice-brokerage/src/app.module',
          port: 13100,
          dependencies: ['database'],
        },
        {
          name: 'arrive',
          modulePath: '../src/app.module',
          port: 13000,
          dependencies: ['auth', 'brokerage'],
        },
      ],
      schemas: [
        {
          schema: 'brokerage',
          migrationsPath: '../../hsoa-microservice-brokerage/src/db/migrations',
          entitiesPattern: '../../hsoa-microservice-brokerage/src/modules/**/*.entity.ts',
        },
      ],
    });

    await harness.setup();
  }, 120000); // 2 minute timeout for startup

  afterAll(async () => {
    await harness.teardown();
  });

  beforeEach(async () => {
    // Clean database between tests
    await harness.cleanSchema('brokerage');
  });

  it('should create an agreement through the full stack', async () => {
    const arriveApp = harness.getService('arrive');

    const response = await request(arriveApp.getHttpServer())
      .post('/agreements')
      .send({
        // ... agreement data
      })
      .expect(201);

    expect(response.headers['location']).toBeDefined();
  });
});
```

### Phase 7: Port Management Strategy

**Test port ranges:**
- Test appservices: 13000-13099
- Test microservices: 13100-13199
- Test database: Dynamic (assigned by testcontainer)

**Benefits:**
- Avoids conflicts with dev services
- Allows running tests while services are running
- Clear separation between test and dev environments

### Phase 8: Migration Running Strategy

**Approach:**
1. On test setup, create fresh schemas in testcontainer
2. Run each service's migrations against its schema
3. Use TypeORM DataSource programmatically:

```typescript
const dataSource = new DataSource({
  type: 'postgres',
  host: container.getHost(),
  port: container.getPort(),
  database: container.getDatabase(),
  schema: 'brokerage',
  username: container.getUsername(),
  password: container.getPassword(),
  migrations: [`${migrationsPath}/*.{ts,js}`],
});

await dataSource.initialize();
await dataSource.runMigrations();
```

### Phase 9: Environment Variable Management

**Strategy:**
```typescript
const originalEnv = { ...process.env };

// Set test environment
process.env.DATABASE_HOST = container.getHost();
process.env.DATABASE_PORT = container.getPort().toString();
process.env.DATABASE_NAME = container.getDatabase();
process.env.DATABASE_SCHEMA = 'brokerage';
process.env.PORT = '13100';

// After tests
Object.assign(process.env, originalEnv);
```

**Alternative:** Use `@nestjs/config` overrides in Test.createTestingModule

### Phase 10: Testing Best Practices

**Recommendations:**

1. **Test Isolation:**
   - Use `beforeEach` to truncate tables
   - Reset auto-increment sequences
   - Clear any cached data

2. **Test Data Management:**
   - Create factory functions for test data
   - Use realistic but minimal data sets
   - Consider database seeding utilities

3. **Performance:**
   - Start services once per test file (beforeAll)
   - Only clean data between tests, not recreate services
   - Use transaction rollbacks for faster cleanup (advanced)

4. **Debugging:**
   - Set high jest timeouts (60-120 seconds)
   - Add console logging for service startup
   - Capture service logs during tests
   - Use `test.only()` for focused debugging

5. **CI/CD Considerations:**
   - Tests run in isolated containers (Docker-in-Docker compatible)
   - No external dependencies required
   - Consistent across environments

## Benefits of This Approach

✅ **Realistic Testing:** Tests hit real HTTP endpoints and databases
✅ **Isolation:** Each test run uses fresh database
✅ **Reusable:** Test utilities work for any service combination
✅ **Fast:** Services start once, database cleans between tests
✅ **Maintainable:** Changes to services don't break test infrastructure
✅ **Debuggable:** Can attach debugger to running services
✅ **CI/CD Ready:** Testcontainers works in Docker environments

## Potential Challenges & Solutions

| Challenge | Solution |
|-----------|----------|
| Slow test startup | Cache compiled modules, start services in parallel |
| Port conflicts | Use dedicated test port ranges (13000+) |
| Complex dependencies | Topological sort for service start order |
| Memory usage | Limit concurrent test files, proper cleanup |
| Migration issues | Validate migrations in isolation first |
| Flaky tests | Add retry logic, better synchronization |

## Estimated Effort

- **Phase 1-2** (Library setup): 2-3 hours
- **Phase 3** (ServiceTestManager): 4-5 hours
- **Phase 4** (DatabaseTestManager): 3-4 hours
- **Phase 5** (E2ETestHarness): 2-3 hours
- **Phase 6** (Example test): 1-2 hours
- **Phase 7-10** (Polish & docs): 2-3 hours

**Total:** ~15-20 hours for complete implementation

## Example Use Cases

### Use Case 1: Testing Agreement Creation
```typescript
// Tests the full flow: arrive -> auth (validate) -> brokerage (create)
it('should create agreement with authentication', async () => {
  // Test hits appservice-arrive
  // Which validates via appservice-auth
  // Which creates data via microservice-brokerage
  const response = await request(arriveApp.getHttpServer())
    .post('/agreements')
    .set('Authorization', 'Bearer token')
    .send(agreementData)
    .expect(201);
});
```

### Use Case 2: Testing Cross-Service Queries
```typescript
// Tests data consistency across services
it('should retrieve agreement with all related data', async () => {
  // Setup: Create data in brokerage
  // Test: Retrieve via arrive appservice
  // Verify: Data is properly transformed and complete
});
```

### Use Case 3: Testing Error Propagation
```typescript
// Tests how errors bubble up through service layers
it('should handle brokerage errors gracefully', async () => {
  // Simulate error condition in brokerage
  // Verify arrive returns appropriate error response
});
```

## Future Enhancements

1. **Service Mocking:** Add ability to mock specific services for faster tests
2. **Transaction Support:** Use database transactions for even faster cleanup
3. **Parallel Test Execution:** Support running multiple test suites concurrently
4. **Test Data Factories:** Create seeder utilities for complex test data
5. **Performance Metrics:** Track and report test execution times
6. **Docker Compose Integration:** Alternative to testcontainers for local dev

## References

- Existing integration tests: `hsoa-microservice-brokerage/src/modules/transactions/transactions.service.integration.spec.ts`
- NestJS Testing Documentation: https://docs.nestjs.com/fundamentals/testing
- TestContainers Documentation: https://testcontainers.com/
- Jest Configuration: https://jestjs.io/docs/configuration
