# Plan: Implement Winston + Loki Logging with HTTP Middleware

## Phase 1: Install Dependencies
1. Add Winston and related packages to appropriate pnpm catalog
2. Add Loki transport for Winston (`winston-loki`)
3. Install dependencies across workspace

## Phase 2: Create hsoa-library-logging Project
1. Create new library project: `hsoa-library-logging`
   - Use templates/library-package.json.tpl as base
   - Set up TypeScript configuration
   - Configure exports in package.json
2. Create directory structure:
   - `/src/winston/` - Winston configuration
   - `/src/loki/` - Loki transport configuration
   - `/src/middleware/` - NestJS HTTP logging middleware
   - `/src/filters/` - Exception filter for error logging
   - `/src/utils/` - Correlation ID and utilities
   - `/src/index.ts` - Main exports
3. Implement Winston logger factory with configurable transports
4. Implement Loki transport configuration
5. Create correlation ID generator and context manager

## Phase 3: Create HTTP Logging Middleware
1. Create NestJS middleware for HTTP request/response logging
2. Capture: method, URL, status code, duration, user context, correlation ID
3. Add X-Correlation-ID header to requests/responses
4. Log request body (configurable, exclude sensitive fields like passwords)
5. Log response metadata
6. Handle error scenarios gracefully

## Phase 4: Create NestJS Integration Components
1. Create NestJS LoggerService wrapper for Winston
2. Create global exception filter for structured error logging
3. Add interceptor for response logging (optional)
4. Export all components as NestJS module

## Phase 5: Integrate with Services
1. Add `hsoa-library-logging` dependency to services (brokerage, auth, etc.)
2. Add Loki configuration to environment template (configuration.ts.tpl)
3. Update service app.module to use logging middleware
4. Replace NestJS default logger with Winston logger
5. Configure log levels per environment (dev/stage/prod)

## Phase 6: Testing & Documentation
1. Test logging in development with local Loki/Grafana
2. Verify structured logs format
3. Test correlation ID propagation across requests
4. Document usage in README.md for hsoa-library-logging
5. Add examples to CLAUDE.md for using the library
6. Create .env.example with Loki configuration

---

## Dependencies to Add

### pnpm-workspace.yaml catalogs:
```yaml
default:
  winston: ^3.11.0
  winston-loki: ^6.1.2
  uuid: ^13.0.0  # Already present

dev:
  '@types/uuid': # Add if not present
```

## Project Structure

```
hsoa-library-logging/
├── src/
│   ├── winston/
│   │   ├── logger.factory.ts
│   │   └── logger.config.ts
│   ├── loki/
│   │   ├── loki-transport.ts
│   │   └── loki.config.ts
│   ├── middleware/
│   │   └── http-logging.middleware.ts
│   ├── filters/
│   │   └── exception-logging.filter.ts
│   ├── utils/
│   │   ├── correlation-id.ts
│   │   └── sanitizer.ts
│   ├── nestjs/
│   │   ├── logger.service.ts
│   │   └── logging.module.ts
│   └── index.ts
├── package.json
├── tsconfig.json
└── README.md
```

## Key Features to Implement

1. **Structured Logging**: JSON format for easy parsing
2. **Correlation IDs**: Track requests across services
3. **Sensitive Data Filtering**: Exclude passwords, tokens, etc.
4. **Performance Tracking**: Log request duration
5. **Error Context**: Capture stack traces and context
6. **Multiple Transports**: Console (dev) + Loki (prod)
7. **Log Levels by Environment**: DEBUG in dev, INFO/WARN in prod
8. **Context Propagation**: User ID, request ID in all logs

## Configuration Example

```typescript
// Environment variables needed
LOKI_HOST=http://localhost:3100
LOKI_SERVICE_NAME=hsoa-appservice-arrive
LOG_LEVEL=info
NODE_ENV=development
```

## Usage Example (After Implementation)

```typescript
import { LoggingModule, WinstonLogger } from '@hsoa/hsoa-library-logging';

@Module({
  imports: [
    LoggingModule.forRoot({
      serviceName: 'hsoa-appservice-arrive',
      lokiUrl: process.env.LOKI_HOST,
      logLevel: process.env.LOG_LEVEL,
    }),
  ],
})
export class ConfigModule {}

// In a service
export class UsersService {
  constructor(private readonly logger: WinstonLogger) {}

  async findOne(id: string) {
    this.logger.info('Fetching user', { userId: id });
    // ... rest of code
  }
}
```
