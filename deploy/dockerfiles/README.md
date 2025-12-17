# Dockerfiles

Multi-stage Dockerfiles for building and deploying arrive-apis services.

## Structure

Each Dockerfile follows a two-stage pattern:

1. **Builder stage** – Installs pnpm, builds dependencies in order, then builds the target service
2. **Production stage** – Copies only the built artifacts needed at runtime

## Adding a New Dependency

> ⚠️ **Important**: When your service depends on another package, you must update **both stages**.

### Stage 1: Build the dependency

Add the package to the build chain in the correct order:

```dockerfile
RUN pnpm --filter hsoa-library-config build && \
    pnpm --filter hsoa-library-commons build && \
    pnpm --filter hsoa-api-brokerage build       # <-- add dependency here
```

### Stage 2: Copy the built dependency

Add a COPY instruction for the dependency:

```dockerfile
COPY --from=builder /app/hsoa-api-brokerage ./hsoa-api-brokerage
```

**Missing the COPY step is a common mistake** – the build will succeed but the container will fail at runtime because the dependency won't exist in the production image.

## Dependency Order

Libraries must be built before packages that depend on them:

1. `hsoa-library-config` (first – no dependencies)
2. `hsoa-library-commons` (depends on config)
3. `hsoa-library-storage` (depends on commons)
4. `hsoa-library-auth` (depends on api-auth)
5. API packages (`hsoa-api-*`)
6. Microservices/Appservices (last)

## Quick Reference

| Service | Port | Dockerfile |
|---------|------|------------|
| arrive (appservice) | 3000 | `arrive.Dockerfile` |
| auth | 3001 | `auth.Dockerfile` |
| brokerage | 3100 | `brokerage.Dockerfile` |
| consumer | 3002 | `consumer.Dockerfile` |
| documents | 3005 | `documents.Dockerfile` |
| messaging | 3003 | `messaging.Dockerfile` |
