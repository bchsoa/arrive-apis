# HSOA Library - Logging

A comprehensive logging library for NestJS applications with built-in PII sanitization, correlation ID tracking, HTTP request/response logging, and structured logging with Winston and Loki integration.

## Features

- 🔒 **Automatic PII Sanitization** - Redacts sensitive data (emails, SSNs, passwords, API keys, phone numbers)
- 🔗 **Correlation ID Tracking** - UUIDv7-based correlation IDs for request tracing across services
- 📝 **HTTP Request/Response Logging** - Comprehensive middleware for logging all HTTP traffic
- 🚨 **Exception Logging** - Global exception filter with context and sanitization
- 🎯 **Structured Logging** - JSON-formatted logs with Winston
- 📊 **Loki Integration** - Optional Grafana Loki transport for centralized log aggregation
- 🧪 **Fully Tested** - 100% test coverage with unit and e2e tests

## Installation

```bash
npm install @hsoa/hsoa-library-logging
```

## Quick Start

### 1. Basic Setup

In your NestJS application module:

```typescript
import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import {
  LoggingModule,
  CorrelationIdMiddleware,
  HttpLoggingMiddleware,
} from '@hsoa/hsoa-library-logging';

@Module({
  imports: [LoggingModule],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(CorrelationIdMiddleware, HttpLoggingMiddleware)
      .forRoutes('*');
  }
}
```

**Note:** The `LoggingModule` is a global module that automatically provides `LoggerService` and the Winston logger instance throughout your application.

### 2. Apply Global Exception Filter

In your `main.ts`:

```typescript
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ExceptionLoggingFilter } from '@hsoa/hsoa-library-logging';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  // Get the logger from the DI container
  const logger = app.get('LOGGER');
  app.useGlobalFilters(new ExceptionLoggingFilter(logger));
  
  await app.listen(3000);
}
bootstrap();
```

### 3. Use LoggerService in Your Code

```typescript
import { Injectable } from '@nestjs/common';
import { LoggerService } from '@hsoa/hsoa-library-logging';

@Injectable()
export class UserService {
  constructor(private readonly logger: LoggerService) {}

  async createUser(userData: any) {
    this.logger.log(
      `Creating user ${userData}`,
      // eslint-disable-next-line prettier/prettier
      UserService.name
    );
    
    try {
      // Your business logic
      return user;
    } catch (error) {
      this.logger.error(
        `Failed to create user ${userData}`, 
        error instanceof Error ? error.stack : String(error),
        // eslint-disable-next-line prettier/prettier
        UserService.name
      );
      throw error;
    }
  }
}
```

## Core Components

### Middleware

#### CorrelationIdMiddleware

Generates or extracts correlation IDs from incoming requests and attaches them to the request object.

- Checks for `x-correlation-id` or `correlation-id` headers
- Generates UUIDv7-based correlation IDs if none provided
- Validates incoming correlation IDs
- Adds correlation ID to response headers

#### HttpLoggingMiddleware

Logs all HTTP requests and responses with timing, status codes, and sanitized data.

**Logged Information:**
- Request: method, URL, path, query params, headers, body, IP
- Response: status code, duration, response size
- Correlation ID for request tracing

### Services

#### LoggerService

NestJS-compatible logger service that wraps Winston logger with additional features.

**Methods:**
- `log(message: string, context?: string)` - Info level logging
- `error(message: string, trace?: string, context?: string)` - Error logging
- `warn(message: string, context?: string)` - Warning logging
- `debug(message: string, context?: string)` - Debug logging
- `verbose(message: string, context?: string)` - Verbose logging
- `logWithContext(level: string, message: string, correlationId?: string, meta?: any)` - Custom logging with correlation ID

### Filters

#### ExceptionLoggingFilter

Global exception filter that catches and logs all exceptions with context and PII sanitization.

**Features:**
- Logs exception message, stack trace, and context
- Sanitizes exception responses before logging
- Includes correlation ID if available
- Works with both HTTP exceptions and generic errors

### Utilities

#### CorrelationIdGenerator

Generates UUIDv7-based correlation IDs with `cid-` prefix.

```typescript
import { CorrelationIdGenerator, generateCorrelationId } from '@hsoa/hsoa-library-logging';

const correlationId = CorrelationIdGenerator.generate();
// Returns: "cid-019b2df1-58b8-77d4-b571-8ed4d5f799c7"

const id = generateCorrelationId();
// Returns: "cid-019b2df1-58b8-77d4-b571-8ed4d5f799c7"
```

#### LogSanitizer

Sanitizes sensitive information from logs.

**Redaction Patterns:**
- Emails → `[REDACTED_EMAIL]`
- SSNs → `[REDACTED_SSN]`
- Passwords → `[REDACTED_PASSWORD]`
- API Keys → `[REDACTED_API_KEY]`
- Auth Tokens → `[REDACTED_TOKEN]`
- Credit Cards → `[REDACTED_CREDIT_CARD]`
- Phone Numbers → `[REDACTED_PHONE]`

```typescript
import { sanitizeLog } from '@hsoa/hsoa-library-logging';

const sanitized = sanitizeLog({
  email: 'user@example.com',
  password: 'secret123',
  ssn: '123-45-6789'
});
// Returns:
// {
//   email: '[REDACTED_EMAIL]',
//   password: '[REDACTED_PASSWORD]',
//   ssn: '[REDACTED_SSN]'
// }
```

### Winston Logger Factory

#### LoggerFactory

Creates a configured Winston logger instance with console and optional Loki transports.

```typescript
import { LoggerFactory } from '@hsoa/hsoa-library-logging';
import { ConfigService } from '@hsoa/hsoa-library-config';

const configService = new ConfigService();
const logger = LoggerFactory('my-app', 'debug', configService);
logger.info('Application started', { port: 3000 });
```

**Parameters:**
- `appName: string` - Application name for log identification
- `logLevel: string` - Log level (error, warn, info, debug, verbose)
- `configService?: ConfigService` - Optional ConfigService for Loki configuration

**Features:**
- JSON formatting
- Timestamp inclusion
- Color-coded console output
- PII sanitization in format layer
- Optional Loki transport (configured via ConfigService and validated with schema)

### Loki Integration

#### Environment Variables

Loki integration is configured using the `@hsoa/hsoa-library-config` package with schema validation:

```bash
# Loki Configuration
LOKI_IS_CONFIGURED=true
LOKI_HOST=http://loki:3100
LOKI_USERNAME=your-username
LOKI_PASSWORD=your-password
APP_NAME=my-app
LOG_LEVEL=info
```

**Note:** All Loki configuration is validated using the `LokiConfigSchema` from `@hsoa/hsoa-library-config`. If `LOKI_IS_CONFIGURED=false` or the environment variable is not set, Loki integration will be disabled and logs will only go to the console.

#### Manual Loki Transport Setup

```typescript
import { createLokiTransport } from '@hsoa/hsoa-library-logging';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { Logger } from 'winston';

const configService = new ConfigService();
const lokiTransport = createLokiTransport(configService, 'my-service');

const logger = new Logger({
  transports: lokiTransport ? [lokiTransport] : []
});
```

## Configuration

### Environment Variables

```bash
# Application Configuration
APP_NAME=my-service
LOG_LEVEL=info
NODE_ENV=production

# Loki Configuration (optional)
LOKI_IS_CONFIGURED=true
LOKI_HOST=http://loki:3100
LOKI_USERNAME=your-username
LOKI_PASSWORD=your-password
APP_NAME=my-service
LOG_LEVEL=info
```

**Configuration Notes:**
- `APP_NAME` and `LOG_LEVEL` are used by the `LoggingModule` to configure the Winston logger
- Loki configuration is loaded from `ConfigService.getLokiConfig()` with schema validation
- If Loki is not configured (`LOKI_IS_CONFIGURED=false`), the logger will only output to console
- In production (`NODE_ENV=production`), Loki transport is enabled if configured; otherwise, console transport is used

### Custom Winston Configuration

```typescript
import { Logger, transports, format } from 'winston';
import { sanitizeLog } from '@hsoa/hsoa-library-logging';

const customLogger = new Logger({
  level: 'debug',
  format: format.combine(
    format.timestamp(),
    format.json(),
    format((info) => sanitizeLog(info))()
  ),
  transports: [
    new transports.Console(),
    new transports.File({ filename: 'app.log' })
  ]
});
```

## Advanced Usage

### Request Context and Correlation IDs

The correlation ID is automatically added to the request object and can be accessed in controllers:

```typescript
import { Controller, Get, Req } from '@nestjs/common';
import { RequestWithCorrelationId } from '@hsoa/hsoa-library-logging';

@Controller('users')
export class UserController {
  @Get()
  findAll(@Req() request: RequestWithCorrelationId) {
    const correlationId = request.correlationId;
    // Use correlation ID for downstream service calls
    return this.userService.findAll(correlationId);
  }
}
```

### Custom Log Sanitization

Extend the sanitization patterns by modifying the `log-sanitizer.ts`:

```typescript
import { sanitizeLog } from '@hsoa/hsoa-library-logging';

// The sanitizer automatically handles nested objects and arrays
const data = {
  user: {
    email: 'user@example.com',
    profile: {
      ssn: '123-45-6789'
    }
  }
};

const sanitized = sanitizeLog(data);
// All nested PII is sanitized
```

## Testing

### Unit Tests

```bash
npm test
```

### E2E Tests

```bash
npm run test:e2e
```

### Test Coverage

```bash
npm run test:cov
```

## Best Practices

1. **Always use LoggerService** instead of console.log for structured logging
2. **Include context** in log messages to aid debugging
3. **Use correlation IDs** when calling downstream services
4. **Don't log sensitive data** - the sanitizer catches common patterns, but be mindful
5. **Set appropriate log levels** - use debug for development, info/warn for production
6. **Monitor log volume** - excessive logging can impact performance
7. **Use structured logging** - pass objects instead of concatenating strings

## Examples

### Complete Service Implementation (hsoa-appservice-arrive)

This example shows a complete implementation based on the `hsoa-appservice-arrive` service.

#### 1. Add Dependencies

Add to your service's `package.json`:

```json
{
  "dependencies": {
    "@hsoa/hsoa-library-logging": "workspace:*",
    "winston": "catalog:"
  }
}
```

#### 2. Configure Application Module

**app.module.ts:**

```typescript
import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule } from '@hsoa/hsoa-library-config';
import {
  LoggingModule,
  CorrelationIdMiddleware,
  HttpLoggingMiddleware,
} from '@hsoa/hsoa-library-logging';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [
    ConfigModule,
    LoggingModule,  // Import globally
    // Your other modules...
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Apply middleware to all routes
    consumer
      .apply(CorrelationIdMiddleware, HttpLoggingMiddleware)
      .forRoutes('*');
  }
}
```

#### 3. Configure Main Bootstrap

**main.ts:**

```typescript
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { LoggerService } from '@hsoa/hsoa-library-logging';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    rawBody: true, // Enable if you need raw body for webhooks
  });
  
  const configService = app.get(ConfigService);

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
    }),
  );

  const port = configService.getServicePort('your-service');
  await app.listen(port);
  
  const logger = app.get(LoggerService);
  logger.log(`Application is running on: http://localhost:${port}`);
  logger.log(`Swagger UI is available at: http://localhost:${port}/api-docs`);
}

bootstrap().catch((err) => {
  console.error(err);
});
```

#### 4. Use LoggerService in Services

**example.service.ts:**

```typescript
import { Injectable } from '@nestjs/common';
import { LoggerService } from '@hsoa/hsoa-library-logging';

@Injectable()
export class ExampleService {
  constructor(private readonly logger: LoggerService) {}

  async performOperation(data: any) {
    this.logger.log(
      'Starting operation',
      // eslint-disable-next-line prettier/prettier
      ExampleService.name
    );
    
    try {
      // Your business logic
      this.logger.debug(
        'Processing data',
        // eslint-disable-next-line prettier/prettier
        ExampleService.name
      );
      
      const result = await this.doSomething(data);
      
      this.logger.log(
        'Operation completed successfully',
        // eslint-disable-next-line prettier/prettier
        ExampleService.name
      );
      return result;
    } catch (error) {
      this.logger.error(
        'Operation failed',
        error instanceof Error ? error.stack : String(error),
        // eslint-disable-next-line prettier/prettier
        ExampleService.name
      );
      throw error;
    }
  }
}
```

#### 5. Environment Configuration Files

Create environment-specific configuration files:

**.env.development:**

```bash
# Development Environment Configuration
LOG_LEVEL=debug
APP_NAME=your-service-name
NODE_ENV=development

# Loki Configuration (optional for dev)
LOKI_IS_CONFIGURED=true
```

**.env.production:**

```bash
# Production Environment Configuration
LOG_LEVEL=warn
APP_NAME=your-service-name
NODE_ENV=production

# Loki Configuration (required for production)
LOKI_IS_CONFIGURED=true
LOKI_HOST=http://loki:3100
LOKI_USERNAME=your-username
LOKI_PASSWORD=your-password
```

**.env.test:**

```bash
# Test Environment Configuration
LOG_LEVEL=error
APP_NAME=your-service-name
NODE_ENV=test

LOKI_IS_CONFIGURED=false
```

#### 6. Feature Module Integration

For feature modules, just ensure LoggingModule is imported at the app level (it's global):

**agreements.module.ts:**

```typescript
import { Module } from '@nestjs/common';
import { AgreementController } from './agreement.controller';
import { AgreementService } from './agreement.service';
// No need to import LoggingModule - it's global

@Module({
  controllers: [AgreementController],
  providers: [AgreementService],
})
export class AgreementsModule {}
```

#### 7. Controller Logging Example

**agreement.controller.ts:**

```typescript
import { Controller, Post, Body } from '@nestjs/common';
import { LoggerService } from '@hsoa/hsoa-library-logging';

@Controller('agreements')
export class AgreementController {
  constructor(
    private readonly agreementService: AgreementService,
    private readonly logger: LoggerService,
  ) {}

  @Post()
  async create(@Body() createDto: CreateAgreementDto) {
    this.logger.log(
      'Creating agreement',
      // eslint-disable-next-line prettier/prettier
      AgreementController.name
    );
    
    const result = await this.agreementService.create(createDto);
    
    this.logger.log(
      `Agreement created: ${result.id}`,
      // eslint-disable-next-line prettier/prettier
      AgreementController.name
    );
    
    return result;
  }
}
```

#### 8. Migration Checklist

When migrating an existing service to use hsoa-library-logging:

1. ✅ Add `@hsoa/hsoa-library-logging` and `winston` to dependencies
2. ✅ Import `LoggingModule` in AppModule
3. ✅ Apply middleware in AppModule.configure()
4. ✅ Update main.ts to use Winston logger for startup logs
5. ✅ Replace all `console.log/error/warn` with `LoggerService` or Winston logger
6. ✅ Replace NestJS `Logger` imports with `LoggerService`
7. ✅ Create environment-specific .env files with LOG_LEVEL configuration
8. ✅ Update services to inject `LoggerService`
9. ✅ Run `pnpm install` to install dependencies
10. ✅ Build and test the service

#### 9. Common Patterns

**Logging in constructors (use OnModuleInit instead):**

```typescript
import { Injectable, OnModuleInit } from '@nestjs/common';
import { LoggerService } from '@hsoa/hsoa-library-logging';

@Injectable()
export class ConfigValidator implements OnModuleInit {
  constructor(private readonly logger: LoggerService) {}

  onModuleInit() {
    // Safe to log here - all dependencies initialized
    if (!process.env.REQUIRED_CONFIG) {
      this.logger.warn(
        'Missing required configuration',
        // eslint-disable-next-line prettier/prettier
        ConfigValidator.name
      );
    }
  }
}
```

**Logging with metadata:**

```typescript
this.logger.log(
  'User login attempt',
  // eslint-disable-next-line prettier/prettier
  AuthService.name
);
// Metadata is automatically added by middleware (correlationId, etc.)
```

**Error logging with context:**

```typescript
try {
  await riskyOperation();
} catch (error) {
  this.logger.error(
    `Operation failed: ${error instanceof Error ? error.message : String(error)}`,
    error instanceof Error ? error.stack : String(error),
    // eslint-disable-next-line prettier/prettier
    MyService.name
  );
  throw error;
}
```

### Exception Handling

```typescript
import { Injectable } from '@nestjs/common';
import { LoggerService } from '@hsoa/hsoa-library-logging';

@Injectable()
export class PaymentService {
  constructor(private readonly logger: LoggerService) {}

  async processPayment(paymentData: any) {
    try {
      // Payment processing logic
      this.logger.log(
        `Payment processed: ${ transactionId: paymentData.id }`,
        // eslint-disable-next-line prettier/prettier
        PaymentService.name
      );
    } catch (error) {
      this.logger.error(
        `Payment processing failed: ${ transactionId: paymentData.id }`,
        error instanceof Error ? error.stack : String(error),
        // eslint-disable-next-line prettier/prettier
        PaymentService.name
      );
      throw error;
    }
  }
}
```

## Troubleshooting

### Logs not appearing

1. Check `LOG_LEVEL` environment variable
2. Ensure middleware is properly configured
3. Verify logger is injected correctly

### PII not being sanitized

1. Ensure you're using the LoggerFactory or applying sanitization format
2. Check if custom patterns need to be added to log-sanitizer.ts
3. Verify the data structure is compatible (nested objects/arrays are supported)

### Correlation IDs not propagating

1. Ensure CorrelationIdMiddleware is applied before other middleware
2. Check that the correlation ID is being passed to downstream services
3. Verify request headers include `x-correlation-id` or `correlation-id`

## License

UNLICENSED - Internal HSOA use only

## Support

For questions and support, please contact the HSOA development team.
