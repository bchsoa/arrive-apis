# Integration Test Plan: Service Testing with Testcontainers

## Overview
This document provides a comprehensive plan for creating integration tests for NestJS services using testcontainers for PostgreSQL. This plan was originally created for `UsersService` in `hsoa-appservice-auth` but is designed to be reusable across other CRUD services in the monorepo.

---

## Table of Contents
1. [Dependencies & Setup](#dependencies--setup)
2. [Test File Structure](#test-file-structure)
3. [Test Setup Configuration](#test-setup-configuration)
4. [Test Cases by CRUD Operation](#test-cases-by-crud-operation)
5. [Test Helpers & Utilities](#test-helpers--utilities)
6. [Reusability Guidelines](#reusability-guidelines)
7. [Expected Benefits](#expected-benefits)
8. [Implementation Checklist](#implementation-checklist)

---

## Dependencies & Setup

### Install Required Packages
```bash
pnpm add -D @testcontainers/postgresql testcontainers
```

**Packages:**
- `@testcontainers/postgresql` - PostgreSQL testcontainer
- `testcontainers` - Core testcontainers library

### Update Jest Configuration

Add module name mapping to `package.json` to resolve workspace packages:

```json
{
  "jest": {
    // ... existing config
    "moduleNameMapper": {
      "^@hsoa/hsoa-api-auth$": "<rootDir>/../../hsoa-api-auth/src",
      "^@hsoa/hsoa-library-commons$": "<rootDir>/../../hsoa-library-commons/src"
    }
  }
}
```

---

## Test File Structure

**File Naming:** `<service-name>.service.integration.spec.ts`

**Example:** `users.service.integration.spec.ts`

```
service.integration.spec.ts
├── Imports & Test Module Setup
├── beforeAll() - Start PostgreSQL container & run migrations
├── afterAll() - Stop container & cleanup
├── beforeEach() - Clear database tables
├── Test Suite: CREATE operations
├── Test Suite: READ operations (findAll, findOne)
├── Test Suite: UPDATE operations
├── Test Suite: DELETE operations (soft delete)
└── Test Suite: Error handling & edge cases
```

---

## Test Setup Configuration

### Container Initialization (beforeAll)

```typescript
describe('ServiceName Integration Tests', () => {
  let postgresContainer: StartedPostgreSqlContainer;
  let dataSource: DataSource;
  let service: YourService;
  let repository: Repository<YourEntity>;
  let module: TestingModule;

  // Increase timeout for integration tests
  jest.setTimeout(60000);

  beforeAll(async () => {
    // 1. Start PostgreSQL testcontainer
    postgresContainer = await new PostgreSqlContainer('postgres:16-alpine')
      .withDatabase('test')
      .withUsername('test')
      .withPassword('test')
      .start();

    // 2. Create TypeORM DataSource
    dataSource = new DataSource({
      type: 'postgres',
      host: postgresContainer.getHost(),
      port: postgresContainer.getPort(),
      username: postgresContainer.getUsername(),
      password: postgresContainer.getPassword(),
      database: postgresContainer.getDatabase(),
      schema: 'your_schema', // e.g., 'auth', 'brokerage'
      entities: [YourEntity],
      namingStrategy: new SnakeNamingStrategy(),
      migrations: [`${__dirname}/../../db/migrations/*.{ts,js}`],
      synchronize: false,
      logging: false,
    });

    // 3. Initialize DataSource
    await dataSource.initialize();

    // 4. Create schema
    await dataSource.query('CREATE SCHEMA IF NOT EXISTS your_schema;');

    // 5. Run migrations
    await dataSource.runMigrations();

    // 6. Create NestJS Testing Module
    module = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'postgres',
          host: postgresContainer.getHost(),
          port: postgresContainer.getPort(),
          username: postgresContainer.getUsername(),
          password: postgresContainer.getPassword(),
          database: postgresContainer.getDatabase(),
          schema: 'your_schema',
          entities: [YourEntity],
          namingStrategy: new SnakeNamingStrategy(),
          synchronize: false,
          logging: false,
        }),
        TypeOrmModule.forFeature([YourEntity]),
      ],
      providers: [YourService],
    }).compile();

    service = module.get<YourService>(YourService);
    repository = module.get<Repository<YourEntity>>('YourEntityRepository');
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
    if (module) {
      await module.close();
    }
    if (postgresContainer) {
      await postgresContainer.stop();
    }
  });

  beforeEach(async () => {
    await clearDatabase();
  });
});
```

### Database Reset (beforeEach)

```typescript
async function clearDatabase(): Promise<void> {
  await dataSource.query('TRUNCATE TABLE your_schema.your_table RESTART IDENTITY CASCADE;');
}
```

---

## Test Cases by CRUD Operation

### CREATE Tests

#### Test: "should create a new entity with all required fields"
**Given:** Valid create request with all required fields

**When:** Call `service.create(request)`

**Then:**
1. Returns response with generated UUID
2. Entity exists in database
3. Password is hashed (if applicable)
4. Default values set correctly
5. Audit fields populated

```typescript
it('should create a new entity with all required fields', async () => {
  // Given
  const request = createTestRequest({
    // ... required fields
  });

  // When
  const response = await service.create(request);

  // Then
  expect(response).toBeDefined();
  expect(response.id).toBeDefined();

  const entityInDb = await getEntityFromDatabase(response.id);
  expect(entityInDb).toBeDefined();
  // ... assertions
});
```

#### Test: "should create entity with optional fields"
Test that optional fields are saved correctly.

#### Test: "should enforce unique constraints"
Test database-level unique constraints (e.g., username, email).

```typescript
it('should enforce unique constraint on field', async () => {
  const request1 = createTestRequest({ uniqueField: 'same-value' });
  const request2 = createTestRequest({ uniqueField: 'same-value' });

  await service.create(request1);

  await expect(service.create(request2)).rejects.toThrow();
});
```

---

### READ Tests (findAll)

#### Test: "findAll() should return empty array when no entities exist"
```typescript
it('should return empty array when no entities exist', async () => {
  const response = await service.findAll();
  expect(response.entities).toEqual([]);
});
```

#### Test: "findAll() should return all entities (excludes sensitive fields)"
Test that sensitive fields (passwords, etc.) are excluded from responses.

#### Test: "findAll() should exclude soft-deleted entities"
Verify soft-deleted records don't appear in results.

---

### READ Tests (findOne)

#### Test: "findOne(id) should return entity by ID"
```typescript
it('should return entity by ID', async () => {
  const created = await createTestEntity();

  const response = await service.findOne(created.id);

  expect(response.entity.id).toBe(created.id);
  // Verify sensitive fields excluded
});
```

#### Test: "findOne(id) should throw NotFoundException for non-existent ID"
```typescript
it('should throw NotFoundException for non-existent ID', async () => {
  const nonExistentId = '00000000-0000-0000-0000-000000000000';

  await expect(service.findOne(nonExistentId)).rejects.toThrow(NotFoundException);
});
```

#### Test: "findOne(id) should throw NotFoundException for soft-deleted entity"

---

### UPDATE Tests

#### Test: "should update entity fields"
```typescript
it('should update entity fields', async () => {
  const created = await createTestEntity();

  const updateRequest = new UpdateRequest();
  updateRequest.field = 'new-value';

  await service.update(created.id, updateRequest);

  const response = await service.findOne(created.id);
  expect(response.entity.field).toBe('new-value');
});
```

#### Test: "should update password and re-hash it" (if applicable)
Verify password updates result in new hash.

#### Test: "should update only provided fields (partial update)"
Test that undefined fields are not modified.

#### Test: "should update optional fields to new values"

#### Test: "should update boolean flags"

#### Test: "should throw NotFoundException when updating non-existent entity"

---

### DELETE Tests (Soft Delete)

#### Test: "should soft-delete entity (sets deletedAt and deleted flag)"
```typescript
it('should soft-delete entity', async () => {
  const created = await createTestEntity();

  await service.remove(created.id);

  const entityInDb = await getEntityFromDatabase(created.id);
  expect(entityInDb!.deleted).toBe(true);
  expect(entityInDb!.deletedAt).not.toBeNull();

  // Entity no longer in findAll
  const allEntities = await service.findAll();
  expect(allEntities.entities.find(e => e.id === created.id)).toBeUndefined();

  // findOne throws NotFoundException
  await expect(service.findOne(created.id)).rejects.toThrow(NotFoundException);
});
```

#### Test: "should preserve entity data after soft delete"
Verify all fields remain intact after soft delete.

#### Test: "should throw NotFoundException when deleting non-existent entity"

#### Test: "should throw NotFoundException when deleting already-deleted entity"

---

## Test Helpers & Utilities

### Helper: createTestRequest()
```typescript
function createTestRequest(overrides?: Partial<CreateRequest>): CreateRequest {
  const request = new CreateRequest();
  request.field1 = overrides?.field1 ?? 'default-value';
  request.field2 = overrides?.field2 ?? `unique_${Date.now()}`;
  // ... set all fields
  return request;
}
```

### Helper: createTestEntity()
```typescript
async function createTestEntity(overrides?: Partial<CreateRequest>): Promise<CreateResponse> {
  const request = createTestRequest(overrides);
  return await service.create(request);
}
```

### Helper: getEntityFromDatabase()
```typescript
async function getEntityFromDatabase(id: string): Promise<YourEntity | null> {
  return await repository.findOne({ where: { id }, withDeleted: true });
}
```

### Helper: clearDatabase()
```typescript
async function clearDatabase(): Promise<void> {
  await dataSource.query('TRUNCATE TABLE your_schema.your_table RESTART IDENTITY CASCADE;');
}
```

---

## Reusability Guidelines

**To adapt this plan for other services:**

### 1. Replace Service-Specific References
- Service name: `UsersService` → `[YourService]`
- Entity: `AuthUserEntity` → `[YourEntity]`
- Schema: `auth` → `[your_schema]`
- Table: `auth_users` → `[your_table]`

### 2. Adjust CRUD Operations
- Map to your service's methods (may not be create/findAll/findOne/update/remove)
- Identify unique constraints and test them
- Adjust for service-specific business logic

### 3. Update Test Data
- Replace entity-specific fields with your entity's fields
- Adjust required vs optional fields
- Update validation rules

### 4. Migration Paths
- Point to your service's migration directory: `${__dirname}/../../db/migrations/*.{ts,js}`

### 5. Schema Initialization
- Update schema name in container startup SQL: `CREATE SCHEMA IF NOT EXISTS [your_schema];`

### 6. Keep Patterns
- Testcontainer setup/teardown
- Database reset strategy (truncate in beforeEach)
- Helper functions structure
- Test categorization (CREATE/READ/UPDATE/DELETE)

---

## Expected Benefits

✅ **Real database testing** - Catches TypeORM entity issues, migrations, constraints
✅ **Isolation** - Each test runs against fresh database state
✅ **CI/CD friendly** - No external database dependencies
✅ **Password security validation** - Verifies bcrypt hashing works (if applicable)
✅ **Soft delete verification** - Ensures audit trail preservation
✅ **Migration validation** - Tests run against actual migration scripts
✅ **Unique constraint testing** - Real database enforces constraints
✅ **Concurrent operation testing** - Can test race conditions

---

## Implementation Checklist

- [ ] Install testcontainers dependencies
- [ ] Add Jest module name mapping for workspace packages
- [ ] Create `<service>.service.integration.spec.ts` file
- [ ] Implement container startup/shutdown (beforeAll/afterAll)
- [ ] Set jest.setTimeout(60000) for container operations
- [ ] Implement database reset (beforeEach)
- [ ] Create test helper functions
- [ ] Implement CREATE test suite
- [ ] Implement READ test suite (findAll + findOne)
- [ ] Implement UPDATE test suite
- [ ] Implement DELETE test suite
- [ ] Implement error handling tests
- [ ] Implement edge case tests
- [ ] Run full test suite and verify all pass
- [ ] Document any environment-specific requirements (Docker must be running)

---

## Running Tests

### Run Integration Tests
```bash
cd <service-directory>
npm test -- <service>.service.integration.spec.ts
```

### Run with Coverage
```bash
npm run test:cov -- <service>.service.integration.spec.ts
```

### Debug Tests
```bash
npm run test:debug -- <service>.service.integration.spec.ts
```

### Requirements
- **Docker must be running** - Testcontainers requires Docker to start PostgreSQL
- Node.js and pnpm installed
- All dependencies installed (`pnpm install`)

---

## GitHub Actions CI/CD Integration

### Overview
Integration tests with testcontainers work seamlessly in GitHub Actions. The workflow has been configured to run testcontainer-based integration tests automatically on every push and pull request.

### Workflow Configuration
The GitHub Actions workflow for `hsoa-appservice-auth` is located at:
- **File:** `.github/workflows/appservice-auth-ci-cd.yml`

### How Testcontainers Work in GitHub Actions

#### ✅ **Fully Supported on Ubuntu Runners**
- Ubuntu runners (`ubuntu-latest`, `ubuntu-22.04`) have Docker pre-installed
- Testcontainers work without any additional configuration
- Container startup adds ~10-30 seconds to test execution time
- Docker images are cached across test runs in the same job

#### Key Features in the Workflow

**1. Separate Unit and Integration Test Jobs**
```yaml
test-unit:
  name: Run Unit Tests
  steps:
    - name: Run unit tests with coverage
      run: pnpm test -- --testPathIgnorePatterns=integration --coverage

test-integration:
  name: Run Integration Tests
  steps:
    - name: Verify Docker availability
      run: docker --version

    - name: Run integration tests
      run: pnpm test -- --testMatch='**/*.integration.spec.ts' --runInBand
```

**2. Migration Validation Job**
```yaml
validate-migrations:
  name: Validate Database Migrations
  steps:
    - name: Start PostgreSQL
      run: docker run -d --name postgres-migration-test -p 5432:5432 postgres:16-alpine

    - name: Run migrations
      run: pnpm run migration:run
```

### Workflow Jobs

The workflow includes these jobs in order:

1. **Build** - Compiles the application
2. **Unit Tests** - Runs unit tests (excludes `*.integration.spec.ts`)
3. **Integration Tests** - Runs testcontainer-based integration tests
4. **Lint** - Runs ESLint
5. **Format Check** - Validates Prettier formatting
6. **Validate Migrations** - Tests migrations against fresh PostgreSQL
7. **Deploy** - Deploys after all checks pass (currently stubbed)

### Test Execution Details

**Unit Tests:**
- Runs first for fast feedback
- Uses Jest with coverage reporting
- Excludes integration tests via `--testPathIgnorePatterns=integration`

**Integration Tests:**
- Runs with `--runInBand` (sequential) for container stability
- Each test file gets its own PostgreSQL container
- Containers are automatically cleaned up by testcontainers
- Uses `--testMatch='**/*.integration.spec.ts'` to run only integration tests

### Environment Variables

Optional testcontainers optimizations:
```yaml
env:
  TESTCONTAINERS_RYUK_DISABLED: false  # Keep Ryuk for cleanup
  TESTCONTAINERS_CHECKS_DISABLE: false # Keep health checks
```

### GitHub Actions Considerations

#### Performance
- **First run:** ~60-90 seconds (includes image download)
- **Subsequent runs:** ~30-45 seconds (images cached)
- **Parallel jobs:** Multiple test jobs can run concurrently with isolated containers

#### Resource Usage
- Each integration test suite consumes ~1-2 minutes of GitHub Actions time
- Ubuntu runners are free for public repos, metered for private repos
- Consider limiting integration test runs to main branches if needed

#### Best Practices for CI

1. **Separate unit and integration tests** - Fast feedback from unit tests
2. **Use `--runInBand`** - Prevents race conditions with container startup
3. **Run integration tests after build** - Ensures compiled code is valid
4. **Cache pnpm dependencies** - Speeds up workflow execution
5. **Upload artifacts on failure** - Debug integration test failures

### Triggering the Workflow

**Automatic triggers:**
- Push to `main`, `develop`, or `feature/**` branches
- Pull requests to `main` or `develop`
- Only when files in these paths change:
  - `hsoa-appservice-auth/**`
  - `hsoa-api-auth/**`
  - `hsoa-library-commons/**`
  - Workspace configuration files

**Manual trigger:**
```bash
# Via GitHub UI: Actions → Appservice Auth CI/CD → Run workflow
# Select environment: dev, stage, or prod
```

### Troubleshooting CI Issues

#### Issue: "Docker daemon not available"
**Cause:** Using non-Ubuntu runner (macOS/Windows)
**Solution:** Ensure workflow uses `runs-on: ubuntu-latest`

#### Issue: "Container failed to start"
**Cause:** Network/timeout issues in GitHub Actions
**Solution:** Increase test timeout or retry failed jobs

#### Issue: "Tests pass locally but fail in CI"
**Cause:** Timing/race conditions or environment differences
**Solution:**
- Use `--runInBand` flag
- Increase test timeouts
- Check for hardcoded localhost references

#### Issue: "Workflow consuming too many minutes"
**Solution:**
- Run integration tests only on specific branches
- Reduce number of integration test files
- Use matrix strategy to parallelize across runners

### Monitoring Test Results

**Coverage Reports:**
- Unit test coverage uploaded as artifact
- Available for 7 days after workflow run
- Download from Actions → Workflow Run → Artifacts

**Integration Test Results:**
- Test output visible in GitHub Actions logs
- Failed tests show full stack traces
- Results uploaded as artifacts on failure

### Local vs CI Differences

| Aspect | Local Development | GitHub Actions CI |
|--------|------------------|-------------------|
| **Docker** | Docker Desktop required | Pre-installed |
| **Performance** | Faster (local resources) | Slower (shared runners) |
| **Image caching** | Persistent across runs | Cached per job only |
| **Cleanup** | Manual or automatic | Automatic via testcontainers |
| **Debugging** | Full access to containers | Log-based debugging |
| **Parallelization** | Can run multiple suites | Uses --runInBand |

### Customizing the Workflow

To modify integration test behavior, update `.github/workflows/appservice-auth-ci-cd.yml`:

**Run tests in parallel:**
```yaml
- name: Run integration tests
  run: pnpm test -- --testMatch='**/*.integration.spec.ts' --maxWorkers=2
```

**Add test result reporting:**
```yaml
- name: Publish test results
  uses: dorny/test-reporter@v1
  if: always()
  with:
    name: Integration Test Results
    path: '**/junit.xml'
    reporter: jest-junit
```

**Run only on specific branches:**
```yaml
test-integration:
  if: github.ref == 'refs/heads/main' || github.ref == 'refs/heads/develop'
```

---

## Example: UsersService Implementation

The complete implementation for `UsersService` can be found at:
- **Test file:** `src/modules/users/users.service.integration.spec.ts`
- **Test results:** All 22 tests passing ✅
- **Coverage:** CREATE (4), READ (6), UPDATE (6), DELETE (4), Edge Cases (2)

### Key Learnings from UsersService Implementation

1. **createdBy field:** Required field from BaseEntity must be populated
   ```typescript
   user.createdBy = 'system'; // TODO: Replace with actual user context
   ```

2. **Soft delete implementation:** Use manual approach for both flags
   ```typescript
   user.deleted = true;
   user.deletedAt = new Date();
   await repository.save(user);
   ```

3. **Password hashing verification:** Test with bcrypt.compare()
   ```typescript
   const passwordMatches = await bcrypt.compare('password', hash);
   expect(passwordMatches).toBe(true);
   ```

---

## Troubleshooting

### Issue: "Exceeded timeout of 5000 ms for a hook"
**Solution:** Add `jest.setTimeout(60000);` inside the describe block

### Issue: "Cannot find module '@hsoa/...'"
**Solution:** Add moduleNameMapper to Jest configuration in package.json

### Issue: "Jest did not exit one second after test run"
**Solution:** Ensure proper cleanup in afterAll - destroy dataSource, close module, stop container

### Issue: "Docker not running"
**Solution:** Start Docker Desktop or Docker daemon before running tests

### Issue: "Port already in use"
**Solution:** Testcontainers uses random ports, but ensure no containers are stuck running:
```bash
docker ps
docker stop $(docker ps -q)
```

---

## Best Practices

1. **One assertion per concept** - Don't overload tests with too many assertions
2. **Clear test names** - Should describe what's being tested and expected outcome
3. **Use helper functions** - Reduces duplication and improves readability
4. **Test isolation** - Each test should be independent (use beforeEach cleanup)
5. **Test real scenarios** - Test edge cases, special characters, concurrent operations
6. **Verify database state** - Don't just test service return values, check DB directly
7. **Mock sparingly** - Integration tests should use real database, not mocks
8. **Document special setup** - If tests require specific config, document it

---

## Future Enhancements

- [ ] Add transaction rollback strategy as alternative to truncate
- [ ] Create shared test utilities package for common helpers
- [ ] Add performance benchmarking for slow operations
- [ ] Create GitHub Actions workflow for running integration tests in CI
- [ ] Add database seeding utilities for complex test scenarios
- [ ] Implement parallel test execution with multiple containers
- [ ] Add snapshot testing for API responses

---

## Additional Resources

- [Testcontainers Documentation](https://node.testcontainers.org/)
- [NestJS Testing Documentation](https://docs.nestjs.com/fundamentals/testing)
- [TypeORM Testing Guide](https://typeorm.io/testing)
- [Jest Documentation](https://jestjs.io/docs/getting-started)

---

**Document Version:** 1.0
**Last Updated:** 2025-11-13
**Author:** Generated for hsoa-appservice-auth UsersService
