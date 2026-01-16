# @hsoa/hsoa-library-health

Shared health check library for HSOA services using @nestjs/terminus.

## Installation

This library is part of the HSOA monorepo workspace and should be automatically available to all services.

## Usage

### Basic Setup (Minimal Health Check)

```typescript
import { Module } from '@nestjs/common';
import { HealthModule } from '@hsoa/hsoa-library-health';

@Module({
  imports: [
    HealthModule.forRoot(), // Simple health check at /health
  ],
})
export class AppModule {}
```

### Using ConfigService (Recommended for Multi-Environment)

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@hsoa/hsoa-library-config';
import { HealthModule } from '@hsoa/hsoa-library-health';

@Module({
  imports: [
    ConfigModule,
    HealthModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        memory: {
          heapUsedThreshold: 200 * 1024 * 1024,
          rssThreshold: 400 * 1024 * 1024,
        },
        // URLs are automatically configured per environment
        http: [
          {
            name: 'auth-service',
            url: `${configService.getServiceUrl('auth')}/health`,
            timeout: 3000,
          },
          {
            name: 'brokerage-service',
            url: `${configService.getServiceUrl('brokerage')}/health`,
            timeout: 3000,
          },
        ],
      }),
    }),
  ],
})
export class AppModule {}
```

### With Database Check (TypeORM)

```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HealthModule } from '@hsoa/hsoa-library-health';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      // your database config
    }),
    HealthModule.forRoot({
      database: true, // Enable database health check
    }),
  ],
})
export class AppModule {}
```

### Full Configuration

```typescript
import { Module } from '@nestjs/common';
import { HealthModule } from '@hsoa/hsoa-library-health';

@Module({
  imports: [
    HealthModule.forRoot({
      path: 'health', // Health check endpoint path (default: 'health')
      database: true, // Check database connectivity
      http: [
        {
          name: 'auth-service',
          url: 'http://localhost:3001/health',
          timeout: 3000,
        },
        {
          name: 'external-api',
          url: 'https://api.example.com/health',
        },
      ],
      memory: {
        heapUsedThreshold: 150 * 1024 * 1024, // 150MB
        rssThreshold: 300 * 1024 * 1024, // 300MB
      },
      disk: {
        path: '/',
        threshold: 0.9, // Alert if disk is 90% full
      },
    }),
  ],
})
export class AppModule {}
```

## Health Check Response

The health check endpoint will return a standardized response:

### Success (200 OK)
```json
{
  "status": "ok",
  "info": {
    "database": { "status": "up" },
    "auth-service": { 
      "status": "up",
      "version": "0.0.1"
    },
    "memory_heap": { "status": "up" },
    "memory_rss": { "status": "up" },
    "disk": { "status": "up" }
  },
  "error": {},
  "details": {
    "database": { "status": "up" },
    "auth-service": { 
      "status": "up",
      "version": "0.0.1"
    },
    "memory_heap": { "status": "up" },
    "memory_rss": { "status": "up" },
    "disk": { "status": "up" }
  },
  "version": {
    "version": "0.0.1",
    "commit": "123456789abcdef",
    "buildTime": "2026-01-06T12:00:00Z",
    "environment": "local",
    "nodeVersion": "v24.12.0"
  }
}
```

### Failure (503 Service Unavailable)
```json
{
  "status": "error",
  "info": {
    "database": { "status": "up" }
  },
  "error": {
    "auth-service": {
      "status": "down",
      "message": "connect ECONNREFUSED"
    }
  },
  "details": {
    "database": { "status": "up" },
    "auth-service": {
      "status": "down",
      "message": "connect ECONNREFUSED"
    }
  }
}
```

## Version Information

Version information is automatically collected from: - version: package.json version (injected via Docker build) - commit: GIT_COMMIT environment variable (injected via Docker build) - buildTime: BUILD_TIME environment variable (injected via Docker build) - environment: BUILD_ENV or NODE_ENV environment variable - nodeVersion: Node.js process.version

### Using VersionService
You can access version info programmatically:

import { VersionService } from '@hsoa/hsoa-library-health';

const versionService = app.get(VersionService);
const versionInfo = versionService.getVersionInfo();


## Configuration Options

### `HealthCheckModuleOptions`

| Option | Type | Description |
|--------|------|-------------|
| `path` | `string` | Health check endpoint path (default: 'health') |
| `database` | `boolean` | Enable database connectivity check |
| `http` | `HttpHealthCheckConfig[]` | Array of HTTP endpoints to check |
| `memory` | `MemoryHealthCheckConfig` | Memory usage thresholds |
| `disk` | `DiskHealthCheckConfig` | Disk space thresholds |

### `HttpHealthCheckConfig`

| Option | Type | Description |
|--------|------|-------------|
| `name` | `string` | Identifier for the health check |
| `url` | `string` | URL to ping |
| `timeout` | `number` | Optional timeout in milliseconds (default: 3000) |

### `MemoryHealthCheckConfig`

| Option | Type | Description |
|--------|------|-------------|
| `heapUsedThreshold` | `number` | Heap memory threshold in bytes |
| `rssThreshold` | `number` | RSS memory threshold in bytes |

### `DiskHealthCheckConfig`

| Option | Type | Description |
|--------|------|-------------|
| `path` | `string` | Path to check disk space |
| `threshold` | `number` | Threshold percentage (0-1) |

## Examples for Each Service

### Microservice with Database
```typescript
// hsoa-microservice-brokerage/src/app.module.ts
HealthModule.forRoot({
  database: true,
  memory: {
    heapUsedThreshold: 150 * 1024 * 1024,
    rssThreshold: 300 * 1024 * 1024,
  },
})
```

### App Service with Dependencies
```typescript
// hsoa-appservice-arrive/src/app.module.ts
HealthModule.forRoot({
  http: [
    {
      name: 'brokerage-api',
      url: 'http://localhost:3002/health',
    },
    {
      name: 'auth-api',
      url: 'http://localhost:3001/health',
    },
  ],
  memory: {
    heapUsedThreshold: 200 * 1024 * 1024,
    rssThreshold: 400 * 1024 * 1024,
  },
})
```

## Testing

Access the health check endpoint:
```bash
curl http://localhost:3000/health
```

## Dependencies

- `@nestjs/terminus` - NestJS health check module
- `@nestjs/axios` - For HTTP health checks
- `@nestjs/typeorm` (optional) - For database health checks
