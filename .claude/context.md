# HSOA Arrive APIs - Monorepo Context

> Comprehensive context file for Claude Code when working with the HSOA Arrive microservices platform

## Quick Reference

**Repository:** hsoa-arrive-apis
**Architecture:** NestJS microservices monorepo
**Package Manager:** pnpm with workspaces
**Build Tool:** Turborepo
**Database:** PostgreSQL (multi-schema)
**Language:** TypeScript
**Main Branch:** main

---

## Project Inventory

### Appservices (Client-Facing Applications)
| Service | Port | Debug | Purpose | Dependencies |
|---------|------|-------|---------|-------------|
| **hsoa-appservice-arrive** | 3000 | 9229 | Main client-facing app | auth-api, brokerage-api, messaging-api, documents-api, auth-lib, config-lib, commons-lib |
| **hsoa-appservice-auth** | 3001 | 9230 | Authentication service | auth-api, config-lib, commons-lib |

### Microservices (Business Logic Services)
| Service | Port | Debug | Schema | Purpose | Key Entities |
|---------|------|-------|--------|---------|-------------|
| **hsoa-microservice-brokerage** | 3100 | 9231 | brokerage | Core brokerage logic | Company, Party, Transaction, Agent |
| **hsoa-microservice-consumer** | 3101 | 9232 | consumer | Client/consumer management | Client, ClientTransaction |
| **hsoa-microservice-messaging** | 3102 | 9233 | messaging | Email/SMS messaging | - |
| **hsoa-microservice-documents** | 3103 | 9234 | documents | Document & e-signature | Document, DocumentTemplate, DocumentType |

### API Packages (Service Contracts)
| API Package | Purpose | Consumed By |
|-------------|---------|-------------|
| **hsoa-api-auth** | Auth service contracts | arrive-app, auth-app, brokerage-ms |
| **hsoa-api-brokerage** | Brokerage service contracts | arrive-app, documents-ms |
| **hsoa-api-consumer** | Consumer service contracts | arrive-app |
| **hsoa-api-messaging** | Messaging service contracts | arrive-app |
| **hsoa-api-documents** | Document service contracts | arrive-app |

### Libraries (Shared Code)
| Library | Purpose | Key Exports |
|---------|---------|------------|
| **hsoa-library-commons** | Base classes, utilities | BaseEntity, BaseModel, LocationHeaderInterceptor, MicroserviceErrorHandler |
| **hsoa-library-auth** | JWT authentication | AuthModule, JwtAuthGuard, JwtStrategy, AuthContextService |
| **hsoa-library-config** | Centralized config | getCognito(), getDatabaseConfig(), getServiceUrl(), getDocuSignConfig() |
| **hsoa-library-storage** | Cloud storage (S3) | StorageModule, StorageService, S3StorageProvider |
| **hsoa-library-logging** | Logging | LoggerService |

---

## Architecture Patterns

### Service Communication Flow
```
Client Application
       ↓
Appservice (e.g., hsoa-appservice-arrive)
       ↓
HTTP Client from API Package (e.g., @hsoa/hsoa-api-brokerage)
       ↓
Microservice Controller (implements API operations interface)
       ↓
Service Layer (business logic)
       ↓
TypeORM Entity → Converter → DTO/Model
       ↓
Return to Appservice
```

### Module Structure (Microservices)
```
src/modules/{feature}/
├── {feature}.controller.ts      # Implements API operations interface
├── {feature}.service.ts         # Business logic
├── {feature}.module.ts          # NestJS module
├── entities/                    # TypeORM entities
│   └── {feature}.entity.ts
├── converters/                  # Entity → DTO converters
│   └── {feature}.converter.ts
└── models/                      # DTOs (if not in API package)
```

### API Package Structure
```
src/
├── api/{feature}/
│   ├── {feature}.operations.ts  # Interface with operation signatures
│   ├── {feature}.model.ts       # Domain model
│   ├── {feature}.enum.ts        # Enumerations
│   ├── input/                   # Request DTOs
│   │   ├── create-{feature}.request.ts
│   │   └── get-{feature}.request.ts
│   └── output/                  # Response DTOs
│       ├── create-{feature}.response.ts
│       └── get-{feature}.response.ts
└── http/
    └── {feature}.client.ts      # HTTP client implementation
```

### Configuration Pattern (Lazy-Loading)

Services use `hsoa-library-config` for centralized, type-safe configuration:

```typescript
import { getCognito, getDatabaseConfig, getServiceUrl } from '@hsoa/hsoa-library-config';

// Lazy-loaded - only validates when called
const cognitoConfig = getCognito();        // For auth services only
const dbConfig = getDatabaseConfig('brokerage');  // For services with DB
const brokerageUrl = getServiceUrl('brokerage');  // Inter-service calls
```

**Benefits:**
- Services without auth don't need Cognito env vars
- Services without DB don't need database env vars
- Clear error messages with missing config
- Single source of truth

### Converter Pattern

Converters are **`@Injectable()` NestJS classes** injected into services via constructor DI:

```typescript
// entities/company.entity.ts
@Entity('companies')
export class CompanyEntity extends BaseEntity {
  @Column() name: string;
  @Column() taxId: string;  // Sensitive!
  @Column() internalNotes: string;  // Internal only!
}

// converters/company.converter.ts
import { Injectable } from '@nestjs/common';

@Injectable()
export class CompanyConverter {
  convertToModel(input: CompanyEntity): Company {
    return {
      id: input.id,
      name: input.name,
      // taxId and internalNotes NOT exposed
      createdAt: input.createdAt,
      updatedAt: input.updatedAt,
    };
  }

  convertManyToModels(input: CompanyEntity[]): Company[] {
    return input.map((e) => this.convertToModel(e));
  }
}

// companies.module.ts — add to providers (and exports if used cross-module)
providers: [CompaniesService, CompanyConverter],

// companies.service.ts — inject via constructor
constructor(
  private readonly companyConverter: CompanyConverter,
) {}

async getById(id: string): Promise<Company> {
  const entity = await this.repo.findOne({ where: { id } });
  return this.companyConverter.convertToModel(entity);  // Protected!
}
```

**Naming conventions:**
- Class: `{Entity}Converter` (e.g., `CompanyConverter`, `DocumentConverter`)
- Methods: `convertToModel` (singular), `convertManyToModels` (plural), `convertToEntity` (reverse)
- For non-entity-to-model converters (e.g., response assemblers), keep descriptive method names

### Location Header Pattern

POST endpoints return 201 with Location header (not the full resource):

```typescript
@Post()
@UseInterceptors(LocationHeaderInterceptor)
async createCompany(@Body() request: CreateCompanyRequest): Promise<CreateCompanyResponse> {
  const company = await this.service.create(request);
  return { id: company.id };  // Just the ID
  // LocationHeaderInterceptor adds: Location: /companies/{id}
  // Response: 201 Created
}
```

---

## Development Workflows

### Starting Services Locally

```bash
# Start all services
pnpm start:local

# Start specific service type
pnpm dev:appservices
pnpm dev:microservices

# Start individual service
pnpm dev:arrive        # hsoa-appservice-arrive
pnpm dev:brokerage     # hsoa-microservice-brokerage

# Debug individual service
pnpm debug:arrive      # Debug port 9229
pnpm debug:brokerage   # Debug port 9231
```

### Database Management

```bash
# Start PostgreSQL
docker-compose up -d

# Run all migrations
pnpm migrate:all

# Run migrations for specific service
pnpm migrate:brokerage
pnpm migrate:documents

# Generate migration (from service directory)
cd hsoa-microservice-brokerage
npm run typeorm -- migration:generate ./src/db/migrations/BLD-###-description -d ./src/db/data-source.ts

# Run migration (from service directory)
npm run typeorm -- migration:run -d ./src/db/data-source.ts
```

**Migration Naming:**
- Pre-production: `db-init`
- Post-production: `BLD-###-short-description`

**Re-running Migrations in Dev:**
TypeORM tracks migrations in the `migrations` table. To re-run:
```sql
DELETE FROM migrations WHERE name = 'BLD123ShortDescription1234567890';
-- Or drop the entire table to reset
```

### Building and Testing

```bash
# Build all packages
pnpm build:all

# Build specific type
pnpm build:appservices
pnpm build:microservices

# Test all packages
pnpm test:all

# Test specific service (from service directory)
cd hsoa-microservice-brokerage
npm test
npm run test:watch
npm run test:cov
npm run test:e2e

# Lint all
pnpm lint:all

# Lint specific service (from service directory)
npm run lint
```

### Creating a New Project

Follow these steps to create a new microservice/appservice:

1. **Generate NestJS project:**
   ```bash
   nest new hsoa-{type}-{name}
   ```

2. **Remove git folder:**
   ```bash
   rm -rf hsoa-{type}-{name}/.git
   ```

3. **Copy appropriate template:**
   ```bash
   # For microservice:
   cp templates/microservice-package.json.tpl hsoa-microservice-{name}/package.json

   # For appservice:
   cp templates/appservice-package.json.tpl hsoa-appservice-{name}/package.json

   # For API:
   cp templates/api-package.json.tpl hsoa-api-{name}/package.json
   ```

4. **Set up database (microservices/appservices only):**
   ```bash
   cd hsoa-{type}-{name}
   mkdir -p src/config src/db/migrations
   cp ../templates/data-source.ts.tpl src/db/data-source.ts
   cp ../templates/tsconfig.typeorm.json.tpl tsconfig.typeorm.json
   ```

5. **Copy environment template:**
   ```bash
   # For appservice (ports 3000-3099):
   cp templates/appservice.env.tpl hsoa-appservice-{name}/.env

   # For microservice (ports 3100-3199):
   cp templates/microservice.env.tpl hsoa-microservice-{name}/.env
   ```

6. **Update configuration:**
   - Edit `.env` and set PORT to next available
   - Update `package.json` name field (replace `[NAME]`)
   - For microservices, add schema to `/docker/init-schemas.sql`:
     ```sql
     CREATE SCHEMA IF NOT EXISTS {schema_name};
     GRANT ALL PRIVILEGES ON SCHEMA {schema_name} TO admin;
     ```

7. **Update root configuration:**
   - Add port assignment to README.md
   - Add dev script to root `package.json`:
     ```json
     "dev:{name}": "pnpm --filter hsoa-{type}-{name} run start:dev"
     ```

8. **Install dependencies:**
   ```bash
   cd hsoa-{type}-{name}
   pnpm install
   ```

---

## Key Configuration Reference

### Required Environment Variables by Service

**All Services:**
- `NODE_ENV` - development/staging/production
- `{SERVICE}_SERVICE_PORT` - Service port number
- `DATABASE_SCHEMA` - Database schema name (for services with DB)

**Services with Authentication (arrive, auth):**
- `COGNITO_USER_POOL_ID`
- `COGNITO_APP_CLIENT_ID`
- `COGNITO_REGION`

**Services with Database (brokerage, consumer, messaging, documents, auth):**
- `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_NAME`
- `DATABASE_USER`, `DATABASE_PASSWORD`
- `DATABASE_SCHEMA` (unique per service)
- `DATABASE_SSL` (true in production)
- `DATABASE_SYNCHRONIZE` (false - always use migrations)
- `DATABASE_LOGGING` (true in dev only)

**Documents Service:**
- DocuSign: `DOCUSIGN_INTEGRATION_KEY`, `DOCUSIGN_USER_ID`, etc.
- S3: `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_S3_BUCKET`

**Messaging Service:**
- SendGrid: `SENDGRID_API_KEY`, `SENDGRID_SENDER_EMAIL`, `SENDGRID_SENDER_FIRSTNAME`, `SENDGRID_SENDER_LASTNAME`, `SENDGRID_ARRIVE_UNSUBSCRIBE_GROUP_ID`
- Twilio: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_SMS_FROM`

### Service URLs (Inter-Service Communication)

Services discover each other via environment variables (defaults to localhost):

```bash
ARRIVE_SERVICE_URL=http://localhost
ARRIVE_SERVICE_PORT=3000
BROKERAGE_SERVICE_URL=http://localhost
BROKERAGE_SERVICE_PORT=3100
# ... etc
```

Access via config library:
```typescript
const brokerageUrl = getServiceUrl('brokerage');  // http://localhost:3100
```

---

## Testing Patterns

### Unit Tests

```typescript
// {feature}.service.spec.ts
describe('CompaniesService', () => {
  let service: CompaniesService;
  let repo: Repository<CompanyEntity>;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        CompaniesService,
        {
          provide: getRepositoryToken(CompanyEntity),
          useValue: {
            findOne: jest.fn(),
            save: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<CompaniesService>(CompaniesService);
    repo = module.get<Repository<CompanyEntity>>(getRepositoryToken(CompanyEntity));
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
```

### Integration Tests (with Testcontainers)

```typescript
// {feature}.integration.spec.ts
import { PostgreSqlContainer } from '@testcontainers/postgresql';

describe('Companies Integration', () => {
  let container: StartedPostgreSqlContainer;
  let app: INestApplication;

  beforeAll(async () => {
    container = await new PostgreSqlContainer().start();

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider('DATABASE_HOST')
      .useValue(container.getHost())
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    await container.stop();
  });
});
```

### E2E Tests

```typescript
// test/companies.e2e-spec.ts
describe('CompaniesController (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/companies (POST)', () => {
    return request(app.getHttpServer())
      .post('/companies')
      .send({ name: 'Test Company' })
      .expect(201)
      .expect((res) => {
        expect(res.headers.location).toMatch(/^\/companies\/.+$/);
      });
  });
});
```

---

## Deployment and CI/CD

### Docker Build Process

**Multi-stage builds** in `/deploy/dockerfiles/{service}.Dockerfile`:

1. **Builder stage:**
   - Node 22 Alpine
   - Install pnpm
   - Copy package files
   - Install dependencies
   - Build libraries first, then APIs, then service
   - **Order matters:** config → commons → APIs → service

2. **Production stage:**
   - Copy built artifacts only
   - Expose service port
   - Run with `node dist/main`

### GitHub Actions Workflows

**Path-based change detection:**
```yaml
# .github/workflows/deploy-dev.yml
on:
  push:
    branches: [develop]
    paths:
      - 'hsoa-appservice-arrive/**'
      - 'hsoa-library-commons/**'
      - 'hsoa-api-brokerage/**'
      # Only builds if these paths changed
```

**Deployment targets:**
- **Dev:** Auto-deploy on push to `develop`
- **Test:** Manual trigger
- **Sandbox:** Manual trigger
- **PR Branches:** Ephemeral deployments for testing

**Infrastructure:**
- AWS EKS cluster: `sscawse1VAE-eks-1`
- Region: `us-east-1`
- ECR: `861990677492.dkr.ecr.us-east-1.amazonaws.com`
- Helm charts in `/deploy/charts/`

---

## Common Issues and Solutions

### "Entity not found" during migration generation

**Problem:** TypeORM can't find your entity.

**Solution:** Ensure entity is in `/src/modules/{feature}/entities/` and matches the glob pattern:
```typescript
// data-source.ts
entities: [`${__dirname}/../modules/**/*.entity.{ts,js}`]
```

### "Configuration validation failed" error

**Problem:** Missing required environment variable.

**Solution:** Check which config method is being called:
- `getCognito()` → Requires `COGNITO_*` vars
- `getDatabaseConfig()` → Requires `DATABASE_*` vars
- `getDocuSignConfig()` → Requires `DOCUSIGN_*` vars

See error message for specific missing variable.

### Port already in use

**Problem:** Service won't start because port is taken.

**Solution:**
```bash
# Kill all reserved ports
pnpm kill:ports

# Or manually find and kill
lsof -ti:3100 | xargs kill -9
```

### Migration already executed

**Problem:** Need to re-run a migration during development.

**Solution:**
```sql
-- Connect to database
psql -h localhost -U admin -d hsoa_db

-- Delete migration record
DELETE FROM migrations WHERE name = 'YourMigration1234567890';

-- Or reset all migrations
DROP TABLE migrations;
```

### Module resolution errors in tests

**Problem:** Jest can't resolve `@hsoa/hsoa-api-*` imports.

**Solution:** Add `moduleNameMapper` to `jest.config.js`:
```json
"moduleNameMapper": {
  "@hsoa/hsoa-api-brokerage": "<rootDir>/../../hsoa-api-brokerage/src",
  "@hsoa/hsoa-library-commons": "<rootDir>/../../hsoa-library-commons/src"
}
```

### Turbo cache issues

**Problem:** Builds succeed but changes not reflected.

**Solution:**
```bash
# Clear turbo cache
rm -rf .turbo node_modules/.cache

# Rebuild
pnpm build:all
```

---

## Code Examples

### Implementing a New Feature

**1. Create entity (microservice):**
```typescript
// src/modules/features/entities/feature.entity.ts
import { Entity, Column } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';

@Entity('features')
export class FeatureEntity extends BaseEntity {
  @Column()
  name: string;

  @Column({ nullable: true })
  description: string;
}
```

**2. Generate migration:**
```bash
npm run typeorm -- migration:generate ./src/db/migrations/BLD-###-add-features -d ./src/db/data-source.ts
```

**3. Create API operations interface:**
```typescript
// API package: src/api/features/feature.operations.ts
export interface FeatureOperations {
  createFeature(request: CreateFeatureRequest): Promise<CreateFeatureResponse>;
  getFeatureById(request: GetFeatureByIdRequest): Promise<GetFeatureResponse>;
}
```

**4. Create DTOs:**
```typescript
// API package: src/api/features/input/create-feature.request.ts
export class CreateFeatureRequest {
  name: string;
  description?: string;
}

// src/api/features/output/create-feature.response.ts
export class CreateFeatureResponse {
  id: string;
}
```

**5. Create model:**
```typescript
// API package: src/api/features/feature.model.ts
export class Feature {
  id: string;
  name: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

**6. Create converter (microservice):**
```typescript
// src/modules/features/converters/feature.converter.ts
import { Injectable } from '@nestjs/common';

@Injectable()
export class FeatureConverter {
  convertToModel(entity: FeatureEntity): Feature {
    return {
      id: entity.id,
      name: entity.name,
      description: entity.description,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    };
  }

  convertManyToModels(entities: FeatureEntity[]): Feature[] {
    return entities.map((e) => this.convertToModel(e));
  }
}
```

**7. Implement service (microservice):**
```typescript
// src/modules/features/features.service.ts
@Injectable()
export class FeaturesService {
  constructor(
    @InjectRepository(FeatureEntity)
    private repo: Repository<FeatureEntity>,
    private readonly featureConverter: FeatureConverter,
  ) {}

  async create(request: CreateFeatureRequest): Promise<Feature> {
    const entity = this.repo.create(request);
    const saved = await this.repo.save(entity);
    return this.featureConverter.convertToModel(saved);
  }

  async getById(id: string): Promise<Feature> {
    const entity = await this.repo.findOne({ where: { id } });
    if (!entity) throw new NotFoundException('Feature not found');
    return this.featureConverter.convertToModel(entity);
  }
}
```

**8. Implement controller (microservice):**
```typescript
// src/modules/features/features.controller.ts
import { FeatureOperations } from '@hsoa/hsoa-api-{service}';

@Controller('features')
@UseInterceptors(LocationHeaderInterceptor)
export class FeaturesController implements FeatureOperations {
  constructor(private service: FeaturesService) {}

  @Post()
  async createFeature(@Body() request: CreateFeatureRequest): Promise<CreateFeatureResponse> {
    const feature = await this.service.create(request);
    return { id: feature.id };
  }

  @Get(':id')
  async getFeatureById(@Param() params: GetFeatureByIdRequest): Promise<GetFeatureResponse> {
    const feature = await this.service.getById(params.id);
    return { feature };
  }
}
```

**9. Create HTTP client (API package):**
```typescript
// API package: src/http/feature.client.ts
import { getServiceUrl } from '@hsoa/hsoa-library-config';

@Injectable()
export class FeatureClient {
  private baseUrl: string;

  constructor(private httpService: HttpService) {
    this.baseUrl = `${getServiceUrl('{service}')}/features`;
  }

  async createFeature(request: CreateFeatureRequest): Promise<CreateFeatureResponse> {
    const { data } = await firstValueFrom(
      this.httpService.post<CreateFeatureResponse>(this.baseUrl, request)
    );
    return data;
  }

  async getFeatureById(request: GetFeatureByIdRequest): Promise<GetFeatureResponse> {
    const { data } = await firstValueFrom(
      this.httpService.get<GetFeatureResponse>(`${this.baseUrl}/${request.id}`)
    );
    return data;
  }
}
```

**10. Use in appservice:**
```typescript
// Appservice: src/modules/features/features.service.ts
import { FeatureClient } from '@hsoa/hsoa-api-{service}';

@Injectable()
export class AppFeaturesService {
  constructor(private featureClient: FeatureClient) {}

  async createFeature(request: CreateFeatureRequest): Promise<CreateFeatureResponse> {
    return this.featureClient.createFeature(request);
  }
}
```

---

## Authentication and Authorization

### Using JWT Auth Guard

```typescript
import { JwtAuthGuard } from '@hsoa/hsoa-library-auth';

// Protect entire controller
@Controller('companies')
@UseGuards(JwtAuthGuard)
export class CompaniesController { }

// Protect specific routes
@Get(':id')
@UseGuards(JwtAuthGuard)
async getById(@Param('id') id: string) { }
```

### Accessing Authenticated User

```typescript
import { AuthContextService } from '@hsoa/hsoa-library-auth';

@Injectable()
export class TransactionsService {
  constructor(private authContext: AuthContextService) {}

  async filterByAuthenticatedAgent() {
    const authUser = this.authContext.getAuthenticatedUser();
    const agentId = authUser.agentId;

    return this.repo.find({
      where: { agentId },
    });
  }
}
```

### Adding Auth Context Interceptor

```typescript
// app.module.ts or main.ts
import { AuthContextInterceptor } from '@hsoa/hsoa-library-auth';

app.useGlobalInterceptors(new AuthContextInterceptor());
```

---

## Logging with hsoa-library-logging

### Module Setup

Import `LoggingModule` globally and apply middleware:

```typescript
import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import {
  LoggingModule,
  CorrelationIdMiddleware,
  HttpLoggingMiddleware,
} from '@hsoa/hsoa-library-logging';

@Module({
  imports: [LoggingModule], // Global module - provides LoggerService everywhere
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(CorrelationIdMiddleware, HttpLoggingMiddleware)
      .forRoutes('*');
  }
}
```

### Bootstrap Configuration

```typescript
import { NestFactory } from '@nestjs/core';
import { LoggerService } from '@hsoa/hsoa-library-logging';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const logger = app.get(LoggerService);
  
  const port = 3000;
  await app.listen(port);
  logger.log(`Application running on http://localhost:${port}`);
}
```

### Using LoggerService in Services/Controllers

```typescript
import { Injectable } from '@nestjs/common';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import { getErrorMessage } from '@hsoa/hsoa-library-commons';

@Injectable()
export class AgreementService {
  constructor(private readonly logger: LoggerService) {}

  async create(data: CreateDto) {
    this.logger.log('Creating agreement', AgreementService.name);
    
    try {
      const result = await this.doCreate(data);
      this.logger.log(`Agreement created: ${result.id}`, AgreementService.name);
      return result;
    } catch (error: unknown) {
      this.logger.error(
        `Failed to create agreement: ${getErrorMessage(error)}`,
        error instanceof Error ? error.stack : undefined,
        AgreementService.name
      );
      throw error;
    }
  }
}
```

### Test Mocking Pattern

Always provide `LoggerService` mock in test modules:

```typescript
const mockLoggerService = {
  log: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
  debug: jest.fn(),
  verbose: jest.fn(),
} as any;

const module: TestingModule = await Test.createTestingModule({
  providers: [
    YourService,
    { provide: LoggerService, useValue: mockLoggerService },
  ],
}).compile();
```

### Environment Variables

```bash
# .env
LOG_LEVEL=info          # error, warn, info, debug, verbose
APP_NAME=hsoa-appservice-arrive

# Optional Loki configuration
LOKI_HOST=http://localhost:3100
LOGGING_PROVIDER=loki
```

---

## Storage Service Usage

### Uploading Files

```typescript
import { StorageService } from '@hsoa/hsoa-library-storage';

@Injectable()
export class DocumentsService {
  constructor(private storageService: StorageService) {}

  async uploadDocument(file: Express.Multer.File): Promise<string> {
    const result = await this.storageService.uploadFile({
      key: `documents/${file.originalname}`,
      body: file.buffer,
      contentType: file.mimetype,
      metadata: {
        uploadedBy: 'user-id',
        documentType: 'contract',
      },
    });

    return result.key;
  }
}
```

### Generating Signed URLs

```typescript
// Download URL (expires in 1 hour)
const downloadUrl = await this.storageService.generateSignedDownloadUrl(
  'documents/contract.pdf',
  3600
);

// Upload URL (for client-side uploads)
const uploadUrl = await this.storageService.generateSignedUploadUrl(
  'documents/upload.pdf',
  3600,
  { 'Content-Type': 'application/pdf' }
);
```

---

## Messaging Service Usage

### Sending Email

```typescript
import { EmailClient } from '@hsoa/hsoa-api-messaging';

@Injectable()
export class NotificationService {
  constructor(private emailClient: EmailClient) {}

  async sendWelcomeEmail(to: string, name: string) {
    await this.emailClient.sendEmail({
      to: [to],
      subject: 'Welcome to Arrive',
      body: `Hello ${name}, welcome to our platform!`,
      isHtml: false,
    });
  }

  async sendTemplateEmail(to: string, templateData: any) {
    await this.emailClient.sendTemplateEmail({
      to: [to],
      templateId: 'd-abc123...',
      dynamicTemplateData: templateData,
    });
  }
}
```

### Sending SMS

```typescript
import { SmsClient } from '@hsoa/hsoa-api-messaging';

@Injectable()
export class NotificationService {
  constructor(private smsClient: SmsClient) {}

  async sendVerificationCode(phoneNumber: string, code: string) {
    await this.smsClient.sendSms({
      to: phoneNumber,
      message: `Your verification code is: ${code}`,
    });
  }
}
```

---

## Best Practices

### Do's ✅

- **Use converters** to protect sensitive entity fields
- **Implement API operations interfaces** in controllers for type safety
- **Use LocationHeaderInterceptor** for POST endpoints
- **Lazy-load configuration** via hsoa-library-config
- **Generate migrations** after entity changes (never use synchronize: true)
- **Name migrations** with JIRA ticket: `BLD-###-description`
- **Use catalog dependencies** for version consistency
- **Run tests** before committing
- **Follow module structure conventions**
- **Use HTTP clients from API packages** for inter-service calls

### Don'ts ❌

- **Don't synchronize database** (always use migrations)
- **Don't expose entities directly** from controllers (use converters)
- **Don't hardcode service URLs** (use getServiceUrl())
- **Don't create entities without adding to data-source.ts** (use auto-load pattern)
- **Don't commit sensitive data** (.env files are gitignored)
- **Don't skip migration naming convention**
- **Don't use different package versions** (use catalogs)
- **Don't access repositories from controllers** (use services)
- **Don't return full resources from POST** (return ID + Location header)

---

## Glossary

- **Appservice:** Client-facing NestJS application with exposed domains/IPs
- **Microservice:** Backend NestJS application with business logic and database
- **API Package:** Companion package providing interfaces, models, and HTTP clients
- **Library:** Shared utility code used across services
- **Converter:** Injectable NestJS class that transforms TypeORM entities to DTOs/models (and vice versa)
- **Operations Interface:** TypeScript interface defining service operations (from API package)
- **Catalog:** pnpm feature for centralized dependency version management
- **Lazy-Loading:** Configuration pattern where optional features are only validated when used
- **Location Header:** HTTP header in POST responses containing the created resource URL
- **DataSource:** TypeORM configuration for database connection and entities
- **Turbo:** Build system that caches task outputs for faster rebuilds

---

## Quick Commands Cheatsheet

```bash
# Development
pnpm dev:arrive               # Start arrive appservice
pnpm dev:brokerage            # Start brokerage microservice
pnpm start:local              # Start full local stack

# Database
docker-compose up -d          # Start PostgreSQL
pnpm migrate:all              # Run all migrations
pnpm migrate:brokerage        # Run migrations for brokerage

# Building & Testing
pnpm build:all                # Build all packages
pnpm test:all                 # Test all packages
pnpm lint:all                 # Lint all packages

# Utilities
pnpm kill:ports               # Kill processes on reserved ports
pnpm reset:local              # Reset local database
pnpm start:clean              # Clean start with DB reset

# From service directory
npm test                      # Run tests
npm run test:watch            # Watch mode
npm run test:cov              # With coverage
npm run test:e2e              # E2E tests
npm run lint                  # Lint
npm run build                 # Build
npm run start:dev             # Start in dev mode
```

---

## Resources

- **JIRA:** https://hsoa.atlassian.net/
- **Documentation:** https://hsoa.atlassian.net/wiki/spaces/IVE/pages/2523138/
- **Repository:** https://github.com/hsoa/arrive-apis (private)

