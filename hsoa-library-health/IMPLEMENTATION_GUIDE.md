# Health Check Implementation Guide

## ✅ Completed: hsoa-appservice-arrive

The health library has been implemented in `hsoa-appservice-arrive` with:
- Memory monitoring (heap and RSS)
- Health endpoint at `/health`
- Commented examples for adding HTTP dependency checks

## 📋 Remaining Services to Implement

### Microservices (with Database)

For microservices that use TypeORM/PostgreSQL:

**Services:**
- `hsoa-microservice-brokerage`
- `hsoa-microservice-consumer`
- `hsoa-microservice-documents`
- `hsoa-microservice-messaging`

**Implementation Steps:**

1. Add dependency to `package.json`:
```json
"dependencies": {
  "@hsoa/hsoa-library-health": "workspace:*",
  // ... other dependencies
}
```

2. Run `pnpm install`

3. Update `app.module.ts`:
```typescript
import { HealthModule } from '@hsoa/hsoa-library-health';

@Module({
  imports: [
    // ... other imports
    HealthModule.forRoot({
      database: true, // Check PostgreSQL connection
      memory: {
        heapUsedThreshold: 150 * 1024 * 1024, // 150MB
        rssThreshold: 300 * 1024 * 1024, // 300MB
      },
    }),
    // ... rest of imports
  ],
})
export class AppModule {}
```

### App Service (no database)

For `hsoa-appservice-auth`:

1. Add dependency to `package.json`:
```json
"dependencies": {
  "@hsoa/hsoa-library-health": "workspace:*",
  // ... other dependencies
}
```

2. Run `pnpm install`

3. Update `app.module.ts`:
```typescript
import { HealthModule } from '@hsoa/hsoa-library-health';

@Module({
  imports: [
    // ... other imports
    HealthModule.forRoot({
      memory: {
        heapUsedThreshold: 200 * 1024 * 1024, // 200MB
        rssThreshold: 400 * 1024 * 1024, // 400MB
      },
      // Optional: Check dependent services
      http: [
        {
          name: 'some-service',
          url: 'http://localhost:3000/health',
          timeout: 3000,
        },
      ],
    }),
    // ... rest of imports
  ],
})
export class AppModule {}
```

## Testing the Health Endpoint

Once implemented, test with:

```bash
# Basic health check
curl http://localhost:3000/health

# Pretty print JSON
curl http://localhost:3000/health | jq

# Check HTTP status
curl -I http://localhost:3000/health
```

## Expected Response

### Success (200 OK)
```json
{
  "status": "ok",
  "info": {
    "database": { "status": "up" },
    "memory_heap": { "status": "up" },
    "memory_rss": { "status": "up" }
  },
  "error": {},
  "details": {
    "database": { "status": "up" },
    "memory_heap": { "status": "up" },
    "memory_rss": { "status": "up" }
  }
}
```

### Failure (503 Service Unavailable)
```json
{
  "status": "error",
  "info": {
    "memory_heap": { "status": "up" }
  },
  "error": {
    "database": {
      "status": "down",
      "message": "connection timeout"
    }
  },
  "details": {
    "database": {
      "status": "down",
      "message": "connection timeout"
    },
    "memory_heap": { "status": "up" }
  }
}
```

## Configuration Options

See the main [README.md](./README.md) for full configuration options.

## Integration with Monitoring Tools

The health endpoint can be used with:
- **Kubernetes**: liveness and readiness probes
- **Docker**: HEALTHCHECK directive
- **Prometheus**: blackbox_exporter
- **Datadog**: HTTP check integration
- **AWS ECS**: health check configuration
