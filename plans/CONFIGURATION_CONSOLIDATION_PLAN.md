# Plan: Consolidate Configuration into hsoa-library-config with Zod Validation

## Overview

Consolidate the dual configuration systems (hsoa-library-config + NestJS ConfigModule) into a single, type-safe configuration library with runtime validation. This will:
- Eliminate duplicate configuration logic across services
- Provide runtime type validation with clear error messages on bootstrap
- Maintain local .env file support per service
- Enforce schema validation before services start

## Current State

**Two Configuration Systems:**
1. **hsoa-library-config**: Global config (service URLs, Cognito)
   - Used by: HTTP clients in API packages
   - No validation, only TypeScript types
   - Hardcoded in `environments/default.ts`

2. **@nestjs/config**: Service-specific config (DocuSign, database)
   - Used by: Individual services and features
   - Runtime checks via manual `if (!value)` statements
   - Pattern: `ConfigModule.forRoot()` + `registerAs()` factories

**Problems:**
- No centralized schema validation
- Type errors only caught at runtime when value is accessed
- Duplicate config patterns across services
- Hardcoded values (e.g., Cognito in JWT strategy)
- No guarantee environment variables are correct types

---

## Phase 1: Setup Foundation (hsoa-library-config)

### 1.1 Add Dependencies

Update `hsoa-library-config/package.json`:

```json
{
  "dependencies": {
    "zod": "catalog:default",
    "dotenv": "catalog:default"
  }
}
```

Add to `pnpm-workspace.yaml` catalogs:

```yaml
catalogs:
  default:
    zod: ^3.22.4
    dotenv: ^16.3.1
```

### 1.2 Create Directory Structure

```
hsoa-library-config/
├── src/
│   ├── schemas/
│   │   ├── global.schema.ts         # Global config (services, cognito)
│   │   ├── database.schema.ts       # Database config
│   │   ├── docusign.schema.ts       # DocuSign config
│   │   ├── auth.schema.ts           # Auth-specific config
│   │   ├── messaging.schema.ts      # Messaging-specific config
│   │   └── index.ts                 # Export all schemas
│   ├── validation/
│   │   └── config-validator.ts      # Validation logic
│   ├── loaders/
│   │   ├── env-loader.ts            # Load .env files
│   │   └── config-loader.ts         # Compose and validate config
│   ├── config.service.ts            # Enhanced ConfigService
│   ├── config.module.ts             # NestJS module
│   └── index.ts
```

---

## Phase 2: Define Schemas with Zod

### 2.1 Global Schema (`schemas/global.schema.ts`)

```typescript
import { z } from 'zod';

// Service configuration schema
const ServiceConfigSchema = z.object({
  url: z.string().url(),
  port: z.number().int().min(1).max(65535),
});

// All services schema
const ServicesSchema = z.object({
  arrive: ServiceConfigSchema,
  auth: ServiceConfigSchema,
  brokerage: ServiceConfigSchema,
  consumer: ServiceConfigSchema,
  messaging: ServiceConfigSchema,
  documents: ServiceConfigSchema,
});

// Cognito schema
const CognitoSchema = z.object({
  userPoolId: z.string().min(1, 'Cognito User Pool ID is required'),
  clientId: z.string().min(1, 'Cognito Client ID is required'),
  region: z.string().min(1, 'Cognito Region is required'),
  authority: z.string().url(),
});

// Global configuration schema
export const GlobalConfigSchema = z.object({
  services: ServicesSchema,
  cognito: CognitoSchema,
  environment: z.enum(['development', 'staging', 'production']).default('development'),
});

export type GlobalConfig = z.infer<typeof GlobalConfigSchema>;
```

### 2.2 Database Schema (`schemas/database.schema.ts`)

```typescript
import { z } from 'zod';

export const DatabaseConfigSchema = z.object({
  host: z.string().min(1, 'Database host is required'),
  port: z.number().int().min(1).max(65535).default(5432),
  name: z.string().min(1, 'Database name is required'),
  schema: z.string().min(1, 'Database schema is required'),
  user: z.string().min(1, 'Database user is required'),
  password: z.string().min(1, 'Database password is required'),
  ssl: z.boolean().default(false),
  synchronize: z.boolean().default(false),
  logging: z.boolean().default(false),
});

export type DatabaseConfig = z.infer<typeof DatabaseConfigSchema>;
```

### 2.3 DocuSign Schema (`schemas/docusign.schema.ts`)

```typescript
import { z } from 'zod';

export const DocuSignConfigSchema = z.object({
  integrationKey: z.string().min(1, 'DocuSign Integration Key is required'),
  userId: z.string().min(1, 'DocuSign User ID is required'),
  authServer: z.string().url('DocuSign Auth Server must be a valid URL'),
  apiHost: z.string().url('DocuSign API Host must be a valid URL'),
  apiVersion: z.string().default('v2/'),
  scopes: z.array(z.string()).default(['signature', 'impersonation']),
  redirectUri: z.string().url().default('http://localhost:3000'),
  privateKeyBase64: z.string().min(1, 'DocuSign Private Key is required'),
  baaTemplateId: z.string().min(1, 'DocuSign BAA Template ID is required'),
});

export type DocuSignConfig = z.infer<typeof DocuSignConfigSchema>;
```

### 2.4 Service-Specific Schemas

Create schemas for each service that composes only what they need:

**Auth Service Schema (`schemas/auth.schema.ts`):**
```typescript
import { z } from 'zod';
import { GlobalConfigSchema } from './global.schema';
import { DatabaseConfigSchema } from './database.schema';

export const AuthServiceConfigSchema = z.object({
  global: GlobalConfigSchema,
  database: DatabaseConfigSchema,
  service: z.object({
    port: z.number().int().min(1).max(65535),
    disableAuth: z.boolean().default(false),
  }),
});

export type AuthServiceConfig = z.infer<typeof AuthServiceConfigSchema>;
```

**Arrive Service Schema (`schemas/arrive.schema.ts`):**
```typescript
import { z } from 'zod';
import { GlobalConfigSchema } from './global.schema';
import { DocuSignConfigSchema } from './docusign.schema';

export const ArriveServiceConfigSchema = z.object({
  global: GlobalConfigSchema,
  docusign: DocuSignConfigSchema,
  service: z.object({
    port: z.number().int().min(1).max(65535),
    disableAuth: z.boolean().default(false),
  }),
});

export type ArriveServiceConfig = z.infer<typeof ArriveServiceConfigSchema>;
```

---

## Phase 3: Configuration Loader and Validator

### 3.1 Environment Loader (`loaders/env-loader.ts`)

```typescript
import * as dotenv from 'dotenv';
import * as path from 'path';
import * as fs from 'fs';

export class EnvLoader {
  /**
   * Load .env file from the service directory
   * Looks for .env in the current working directory
   */
  static load(): void {
    const envPath = path.resolve(process.cwd(), '.env');

    if (fs.existsSync(envPath)) {
      console.log(`Loading environment from: ${envPath}`);
      dotenv.config({ path: envPath });
    } else {
      console.log('No .env file found, using system environment variables');
    }
  }

  /**
   * Parse environment variable as integer with validation
   */
  static parseInt(key: string, defaultValue?: number): number {
    const value = process.env[key];
    if (!value) {
      if (defaultValue !== undefined) return defaultValue;
      throw new Error(`Environment variable ${key} is required`);
    }

    const parsed = parseInt(value, 10);
    if (isNaN(parsed)) {
      throw new Error(`Environment variable ${key} must be a valid integer, got: ${value}`);
    }

    return parsed;
  }

  /**
   * Parse environment variable as boolean
   */
  static parseBoolean(key: string, defaultValue = false): boolean {
    const value = process.env[key];
    if (!value) return defaultValue;

    return value.toLowerCase() === 'true';
  }

  /**
   * Get required string value
   */
  static getString(key: string, defaultValue?: string): string {
    const value = process.env[key];
    if (!value) {
      if (defaultValue !== undefined) return defaultValue;
      throw new Error(`Environment variable ${key} is required`);
    }
    return value;
  }

  /**
   * Get array from comma-separated string
   */
  static getArray(key: string, defaultValue: string[] = []): string[] {
    const value = process.env[key];
    if (!value) return defaultValue;

    return value.split(',').map(s => s.trim()).filter(s => s.length > 0);
  }
}
```

### 3.2 Config Validator (`validation/config-validator.ts`)

```typescript
import { z, ZodError } from 'zod';

export class ConfigValidator {
  /**
   * Validate configuration against a Zod schema
   * Throws detailed error if validation fails
   */
  static validate<T>(schema: z.ZodSchema<T>, data: unknown, serviceName: string): T {
    try {
      return schema.parse(data);
    } catch (error) {
      if (error instanceof ZodError) {
        const errors = error.errors.map(err => {
          const path = err.path.join('.');
          return `  - ${path}: ${err.message}`;
        }).join('\n');

        throw new Error(
          `\n❌ Configuration validation failed for ${serviceName}:\n${errors}\n\n` +
          `Please check your .env file and environment variables.`
        );
      }
      throw error;
    }
  }

  /**
   * Validate and return config with helpful error message
   */
  static validateOrExit<T>(schema: z.ZodSchema<T>, data: unknown, serviceName: string): T {
    try {
      return this.validate(schema, data, serviceName);
    } catch (error) {
      console.error(error.message);
      process.exit(1);
    }
  }
}
```

### 3.3 Config Loader (`loaders/config-loader.ts`)

```typescript
import { EnvLoader } from './env-loader';
import { ConfigValidator } from '../validation/config-validator';
import { GlobalConfigSchema, GlobalConfig } from '../schemas/global.schema';

export class ConfigLoader {
  /**
   * Load global configuration from environment
   */
  static loadGlobalConfig(): GlobalConfig {
    // Load .env file first
    EnvLoader.load();

    const cognitoUserPoolId = EnvLoader.getString('COGNITO_USER_POOL_ID');
    const cognitoRegion = EnvLoader.getString('COGNITO_REGION');

    const rawConfig = {
      environment: process.env.NODE_ENV || 'development',
      services: {
        arrive: {
          url: EnvLoader.getString('ARRIVE_SERVICE_URL', 'http://localhost:3000'),
          port: EnvLoader.parseInt('ARRIVE_SERVICE_PORT', 3000),
        },
        auth: {
          url: EnvLoader.getString('AUTH_SERVICE_URL', 'http://localhost:3001'),
          port: EnvLoader.parseInt('AUTH_SERVICE_PORT', 3001),
        },
        brokerage: {
          url: EnvLoader.getString('BROKERAGE_SERVICE_URL', 'http://localhost:3100'),
          port: EnvLoader.parseInt('BROKERAGE_SERVICE_PORT', 3100),
        },
        consumer: {
          url: EnvLoader.getString('CONSUMER_SERVICE_URL', 'http://localhost:3101'),
          port: EnvLoader.parseInt('CONSUMER_SERVICE_PORT', 3101),
        },
        messaging: {
          url: EnvLoader.getString('MESSAGING_SERVICE_URL', 'http://localhost:3102'),
          port: EnvLoader.parseInt('MESSAGING_SERVICE_PORT', 3102),
        },
        documents: {
          url: EnvLoader.getString('DOCUMENTS_SERVICE_URL', 'http://localhost:3103'),
          port: EnvLoader.parseInt('DOCUMENTS_SERVICE_PORT', 3103),
        },
      },
      cognito: {
        userPoolId: cognitoUserPoolId,
        clientId: EnvLoader.getString('COGNITO_APP_CLIENT_ID'),
        region: cognitoRegion,
        authority: `https://cognito-idp.${cognitoRegion}.amazonaws.com/${cognitoUserPoolId}`,
      },
    };

    return ConfigValidator.validateOrExit(GlobalConfigSchema, rawConfig, 'Global');
  }
}
```

---

## Phase 4: Enhanced ConfigService

### 4.1 Update ConfigService (`config.service.ts`)

```typescript
import { Injectable } from '@nestjs/common';
import { ConfigLoader } from './loaders/config-loader';
import { GlobalConfig } from './schemas/global.schema';
import { DatabaseConfig, DatabaseConfigSchema } from './schemas/database.schema';
import { DocuSignConfig, DocuSignConfigSchema } from './schemas/docusign.schema';
import { EnvLoader } from './loaders/env-loader';
import { ConfigValidator } from './validation/config-validator';

@Injectable()
export class ConfigService {
  private readonly globalConfig: GlobalConfig;

  constructor() {
    this.globalConfig = ConfigLoader.loadGlobalConfig();
  }

  /**
   * Get global configuration
   */
  getGlobal(): GlobalConfig {
    return this.globalConfig;
  }

  /**
   * Get service URL by name
   */
  getServiceUrl(name: keyof GlobalConfig['services']): string {
    return this.globalConfig.services[name].url;
  }

  /**
   * Get service port by name
   */
  getServicePort(name: keyof GlobalConfig['services']): number {
    return this.globalConfig.services[name].port;
  }

  /**
   * Get Cognito configuration
   */
  getCognito() {
    return this.globalConfig.cognito;
  }

  /**
   * Get environment
   */
  getEnvironment() {
    return this.globalConfig.environment;
  }

  /**
   * Load and validate database configuration
   */
  getDatabaseConfig(serviceName: string): DatabaseConfig {
    const rawConfig = {
      host: EnvLoader.getString('DATABASE_HOST', 'localhost'),
      port: EnvLoader.parseInt('DATABASE_PORT', 5432),
      name: EnvLoader.getString('DATABASE_NAME', 'hsoa_db'),
      schema: EnvLoader.getString('DATABASE_SCHEMA'),
      user: EnvLoader.getString('DATABASE_USER', 'admin'),
      password: EnvLoader.getString('DATABASE_PASSWORD', 'admin'),
      ssl: EnvLoader.parseBoolean('DATABASE_SSL', false),
      synchronize: EnvLoader.parseBoolean('DATABASE_SYNCHRONIZE', false),
      logging: EnvLoader.parseBoolean('DATABASE_LOGGING', false),
    };

    return ConfigValidator.validateOrExit(DatabaseConfigSchema, rawConfig, serviceName);
  }

  /**
   * Load and validate DocuSign configuration
   */
  getDocuSignConfig(serviceName: string): DocuSignConfig {
    const rawConfig = {
      integrationKey: EnvLoader.getString('DOCUSIGN_INTEGRATION_KEY'),
      userId: EnvLoader.getString('DOCUSIGN_USER_ID'),
      authServer: EnvLoader.getString('DOCUSIGN_AUTH_SERVER'),
      apiHost: EnvLoader.getString('DOCUSIGN_API_HOST'),
      apiVersion: EnvLoader.getString('DOCUSIGN_API_VERSION', 'v2/'),
      scopes: EnvLoader.getArray('DOCUSIGN_SCOPES', ['signature', 'impersonation']),
      redirectUri: EnvLoader.getString('DOCUSIGN_REDIRECT_URI', 'http://localhost:3000'),
      privateKeyBase64: EnvLoader.getString('DOCUSIGN_PRIVATE_KEY_BASE64'),
      baaTemplateId: EnvLoader.getString('DOCUSIGN_BAA_TEMPLATE_ID'),
    };

    return ConfigValidator.validateOrExit(DocuSignConfigSchema, rawConfig, serviceName);
  }

  /**
   * Generic get method for backward compatibility
   * @deprecated Use specific getters instead
   */
  get<T>(path: string): T | undefined {
    return path
      .split('.')
      .reduce((obj: any, key) => obj?.[key], this.globalConfig) as T;
  }
}
```

---

## Phase 5: Service Migration Pattern

### 5.1 Update Service (Example: hsoa-appservice-arrive)

**Before (app.module.ts):**
```typescript
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    AuthModule,
    AgreementsModule,
    ProfileModule,
  ],
})
export class AppModule {}
```

**After (app.module.ts):**
```typescript
import { ConfigModule } from '@hsoa/hsoa-library-config';

@Module({
  imports: [
    ConfigModule,  // Now uses enhanced library config
    AuthModule,
    AgreementsModule,
    ProfileModule,
  ],
})
export class AppModule {}
```

**Before (agreements.module.ts):**
```typescript
import { ConfigModule } from '@nestjs/config';
import docusignConfig from '../../config/docusign.config';

@Module({
  imports: [
    ConfigModule.forFeature(docusignConfig),
    // ...
  ],
})
export class AgreementsModule {}
```

**After (agreements.module.ts):**
```typescript
import { ConfigModule } from '@hsoa/hsoa-library-config';

@Module({
  imports: [
    ConfigModule,  // DocuSign config loaded via ConfigService
    // ...
  ],
})
export class AgreementsModule {}
```

**Before (docusign.service.ts):**
```typescript
import { ConfigService } from '@nestjs/config';

constructor(private configService: ConfigService) {
  const authServer = this.configService.get('docusign.authServer');
  // ...
}
```

**After (docusign.service.ts):**
```typescript
import { ConfigService } from '@hsoa/hsoa-library-config';

constructor(private configService: ConfigService) {
  const docusignConfig = this.configService.getDocuSignConfig('arrive');
  const authServer = docusignConfig.authServer;
  // Now type-safe! TypeScript knows all properties
}
```

### 5.2 Update Microservice (Example: hsoa-microservice-brokerage)

**Before (app.module.ts):**
```typescript
import configuration from './config/configuration';

@Module({
  imports: [
    ConfigModule.forRoot({
      load: [configuration],
      isGlobal: true,
    }),
    TypeOrmModule.forRoot(AppDataSource.options),
    // ...
  ],
})
export class AppModule {}
```

**After (app.module.ts):**
```typescript
import { ConfigModule, ConfigService } from '@hsoa/hsoa-library-config';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const dbConfig = configService.getDatabaseConfig('brokerage');
        return {
          type: 'postgres',
          host: dbConfig.host,
          port: dbConfig.port,
          username: dbConfig.user,
          password: dbConfig.password,
          database: dbConfig.name,
          schema: dbConfig.schema,
          ssl: dbConfig.ssl,
          synchronize: dbConfig.synchronize,
          logging: dbConfig.logging,
          entities: ['dist/**/*.entity.js'],
          migrations: ['dist/db/migrations/*.js'],
        };
      },
    }),
    // ...
  ],
})
export class AppModule {}
```

**Delete:** `src/config/configuration.ts` (no longer needed)

### 5.3 Update JWT Strategy

**Before (jwt.strategy.ts):**
```typescript
constructor(
  private readonly configService: ConfigService,
  private readonly userClient: UserClient,
) {
  // Hardcoded values!
  const authority = 'https://cognito-idp.us-east-1.amazonaws.com/us-east-1_My3Bhs1Oa';
  const clientId = '32f8johe38i2lanp3jqspuvgko';
  // ...
}
```

**After (jwt.strategy.ts):**
```typescript
import { ConfigService } from '@hsoa/hsoa-library-config';

constructor(
  private readonly configService: ConfigService,
  private readonly userClient: UserClient,
) {
  const cognito = this.configService.getCognito();
  const authority = cognito.authority;
  const jwksUri = `${authority}/.well-known/jwks.json`;

  super({
    jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
    ignoreExpiration: false,
    issuer: authority,
    algorithms: ['RS256'],
    secretOrKeyProvider: passportJwtSecret({
      cache: true,
      rateLimit: true,
      jwksRequestsPerMinute: 5,
      jwksUri: jwksUri,
    }),
  });
}

async validate(payload: CognitoJwtPayload): Promise<ValidationResponse> {
  const cognito = this.configService.getCognito();
  const clientId = cognito.clientId;

  if (payload.client_id !== clientId && payload.aud !== clientId) {
    throw new UnauthorizedException('Invalid client_id or audience');
  }
  // ...
}
```

---

## Phase 6: Environment Variable Documentation

### 6.1 Create .env.example Files

**hsoa-appservice-arrive/.env.example:**
```bash
# Service Configuration
PORT=3000
NODE_ENV=development

# Cognito Configuration (Required)
COGNITO_USER_POOL_ID=us-east-1_xxxxxxxxx
COGNITO_APP_CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxx
COGNITO_REGION=us-east-1

# DocuSign Configuration (Required)
DOCUSIGN_INTEGRATION_KEY=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
DOCUSIGN_USER_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
DOCUSIGN_AUTH_SERVER=https://account-d.docusign.com
DOCUSIGN_API_HOST=https://demo.docusign.net
DOCUSIGN_API_VERSION=v2/
DOCUSIGN_SCOPES=signature,impersonation
DOCUSIGN_REDIRECT_URI=http://localhost:3000
DOCUSIGN_PRIVATE_KEY_BASE64=base64_encoded_private_key
DOCUSIGN_BAA_TEMPLATE_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx

# Service URLs (Optional - defaults to localhost)
AUTH_SERVICE_URL=http://localhost:3001
BROKERAGE_SERVICE_URL=http://localhost:3100
MESSAGING_SERVICE_URL=http://localhost:3102
```

**hsoa-microservice-brokerage/.env.example:**
```bash
# Service Configuration
PORT=3100
NODE_ENV=development

# Database Configuration (Required)
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=hsoa_db
DATABASE_SCHEMA=brokerage
DATABASE_USER=admin
DATABASE_PASSWORD=admin
DATABASE_SSL=false
DATABASE_SYNCHRONIZE=false
DATABASE_LOGGING=false

# Cognito Configuration (Required)
COGNITO_USER_POOL_ID=us-east-1_xxxxxxxxx
COGNITO_APP_CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxx
COGNITO_REGION=us-east-1
```

---

## Phase 7: Migration Checklist

### 7.1 Per Service Migration Steps

For each service (arrive, auth, brokerage, consumer, messaging, documents):

1. **Update package.json**
   ```json
   {
     "dependencies": {
       "@hsoa/hsoa-library-config": "workspace:*"
     }
   }
   ```

2. **Remove old dependencies** (if only used for config)
   ```bash
   # Remove @nestjs/config if no longer needed
   pnpm remove @nestjs/config
   ```

3. **Update imports**
   ```typescript
   // Change all:
   import { ConfigService } from '@nestjs/config';
   // To:
   import { ConfigService } from '@hsoa/hsoa-library-config';
   ```

4. **Update app.module.ts**
   - Remove `ConfigModule.forRoot()`
   - Import `ConfigModule` from `@hsoa/hsoa-library-config`

5. **Update feature modules**
   - Remove `ConfigModule.forFeature()` calls
   - Delete `src/config/*.config.ts` files

6. **Update service constructors**
   - Change from `this.configService.get('key')` to specific getters
   - Example: `this.configService.getDatabaseConfig('serviceName')`

7. **Test bootstrap**
   ```bash
   pnpm --filter <service-name> run start:dev
   ```
   - Should fail with clear error if any required env vars are missing
   - Should fail with type error if env vars are wrong type

8. **Create .env.example**
   - Document all required environment variables
   - Include types and examples

9. **Update CLAUDE.md**
   - Add configuration examples
   - Document new patterns

### 7.2 Migration Order

Migrate services in this order (least dependent → most dependent):

1. **hsoa-library-config** (implement new features)
2. **hsoa-library-auth** (update JWT strategy)
3. **hsoa-microservice-brokerage** (test database config)
4. **hsoa-microservice-consumer** (test database config)
5. **hsoa-microservice-messaging** (test database config)
6. **hsoa-microservice-documents** (test database config)
7. **hsoa-appservice-auth** (test database + cognito)
8. **hsoa-appservice-arrive** (test DocuSign config)

---

## Phase 8: Testing Strategy

### 8.1 Unit Tests

Create tests for ConfigService:

```typescript
// hsoa-library-config/src/config.service.spec.ts
describe('ConfigService', () => {
  beforeEach(() => {
    // Set up test environment variables
    process.env.COGNITO_USER_POOL_ID = 'test-pool';
    process.env.COGNITO_APP_CLIENT_ID = 'test-client';
    process.env.COGNITO_REGION = 'us-east-1';
  });

  it('should load and validate global config', () => {
    const service = new ConfigService();
    const cognito = service.getCognito();

    expect(cognito.userPoolId).toBe('test-pool');
    expect(cognito.clientId).toBe('test-client');
    expect(cognito.region).toBe('us-east-1');
  });

  it('should fail on invalid port', () => {
    process.env.ARRIVE_SERVICE_PORT = 'invalid';

    expect(() => new ConfigService()).toThrow(/must be a valid integer/);
  });

  it('should validate database config', () => {
    const service = new ConfigService();
    process.env.DATABASE_SCHEMA = 'test_schema';

    const dbConfig = service.getDatabaseConfig('test-service');

    expect(dbConfig.schema).toBe('test_schema');
    expect(dbConfig.port).toBe(5432); // default
  });
});
```

### 8.2 Integration Tests

Test that services bootstrap correctly:

```typescript
// Test that service starts with valid config
describe('AppModule Bootstrap', () => {
  it('should bootstrap with valid environment', async () => {
    const app = await NestFactory.create(AppModule);
    await app.init();

    const configService = app.get(ConfigService);
    expect(configService).toBeDefined();

    await app.close();
  });

  it('should fail to bootstrap with missing required env vars', async () => {
    delete process.env.COGNITO_USER_POOL_ID;

    await expect(NestFactory.create(AppModule)).rejects.toThrow(
      /Cognito User Pool ID is required/
    );
  });
});
```

### 8.3 Manual Testing Checklist

For each migrated service:

- [ ] Service starts successfully with valid .env
- [ ] Service fails with clear error when required env var is missing
- [ ] Service fails with clear error when env var has wrong type
- [ ] HTTP clients can resolve service URLs
- [ ] Database connections work (for microservices)
- [ ] Feature-specific config loads correctly (DocuSign, etc.)
- [ ] Logs show which .env file was loaded

---

## Phase 9: Documentation Updates

### 9.1 Update CLAUDE.md

Add configuration section:

```markdown
## Configuration

All services use `@hsoa/hsoa-library-config` for centralized, type-safe configuration.

### Setup

1. Copy `.env.example` to `.env` in the service directory
2. Fill in required environment variables
3. Service will validate config on bootstrap and exit with clear errors if invalid

### Usage

```typescript
import { ConfigService } from '@hsoa/hsoa-library-config';

@Injectable()
export class MyService {
  constructor(private configService: ConfigService) {
    // Get service URLs
    const brokerageUrl = this.configService.getServiceUrl('brokerage');

    // Get Cognito config
    const cognito = this.configService.getCognito();

    // Get database config (validated!)
    const dbConfig = this.configService.getDatabaseConfig('my-service');

    // Get DocuSign config (validated!)
    const docusign = this.configService.getDocuSignConfig('arrive');
  }
}
```

### Adding New Config

1. Create schema in `hsoa-library-config/src/schemas/`
2. Add loader method to `ConfigService`
3. Document in service's `.env.example`
```

### 9.2 Create Migration Guide

```markdown
# Configuration Migration Guide

## Quick Start

1. Install updated library: `pnpm install`
2. Update imports:
   ```typescript
   // Old
   import { ConfigService } from '@nestjs/config';
   // New
   import { ConfigService } from '@hsoa/hsoa-library-config';
   ```
3. Replace generic `get()` calls with typed getters
4. Remove `src/config/` directory
5. Test: `pnpm run start:dev`

## Common Patterns

### Before → After

**Database Config:**
```typescript
// Before
const host = this.configService.get('database.host');
const port = this.configService.get('database.port'); // might be string!

// After
const dbConfig = this.configService.getDatabaseConfig('my-service');
const host = dbConfig.host; // guaranteed string
const port = dbConfig.port; // guaranteed number
```

**Service URLs:**
```typescript
// Before
const url = process.env.BROKERAGE_URL || 'http://localhost:3100';

// After
const url = this.configService.getServiceUrl('brokerage');
```
```

---

## Benefits After Implementation

1. **Type Safety**: All config is validated at runtime with Zod
2. **Clear Errors**: Failed validation shows exactly what's wrong:
   ```
   ❌ Configuration validation failed for arrive:
     - docusign.integrationKey: Required
     - database.port: Expected number, received string
   ```
3. **Single Source of Truth**: No duplicate config logic
4. **Auto-complete**: TypeScript knows all config properties
5. **Documentation**: Schemas serve as documentation
6. **Fail Fast**: Services won't start with bad config
7. **Easier Testing**: Mock config in one place
8. **No Hardcoded Values**: Everything comes from environment

---

## Rollback Plan

If issues arise during migration:

1. Each service can be reverted independently
2. hsoa-library-config maintains backward compatibility with `get()` method
3. Keep old config files until all services migrated
4. Git tag before starting migration: `git tag pre-config-migration`
