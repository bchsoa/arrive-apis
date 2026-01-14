# Plan: Add Version Information to Health Check Endpoint

## Overview

Enhance the existing `hsoa-library-health` health check endpoint to include version metadata for all services. This provides visibility into which version of each service is running in each environment without requiring additional endpoints or complexity.

**Strategy**: Pre-production versioning using **0.0.1 + Git SHA** as source of truth.

## Current State

### What We Have
- All services at version **0.0.1** (pre-production)
- Existing `/health` endpoints across all services via `hsoa-library-health`
- Docker images already tagged with **git SHA** (`dev-abc12345`, `sandbox-e5f6g7h8`)
- Kubernetes health checks hitting `/health` endpoint
- No version tracking in health responses

### What We Need
- Version metadata in health check responses
- Git commit SHA injected at build time
- Build timestamp for deployments
- Environment identification (dev/sandbox/stage/prod)
- Minimal code changes to existing services

---

## Goals

1. **Visibility**: Know exactly what version is running in each environment
2. **Traceability**: Link running services to git commits and builds
3. **Zero Breaking Changes**: Enhance existing health endpoint without disruption
4. **Low Maintenance**: Automatic injection via CI/CD, no manual version bumping (yet)
5. **Future-Ready**: Structure supports semantic versioning when ready for production

---

## Phase 1: Update Docker Build for Metadata Injection

### 1.1 Modify Dockerfile Template

All services use multi-stage Docker builds. We need to inject build-time metadata as environment variables.

**File**: `hsoa-appservice-arrive/Dockerfile` (and similar for all services)

```dockerfile
# Build stage
FROM node:22-slim AS build
ARG PNPM_VERSION=10.21.0

RUN npm install -g pnpm@${PNPM_VERSION}

WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY hsoa-* ./

RUN pnpm install --frozen-lockfile
RUN pnpm --filter @hsoa/hsoa-appservice-arrive run build

# Production stage
FROM node:22-slim AS production
ARG PNPM_VERSION=10.21.0

# Build-time arguments for version metadata
ARG GIT_COMMIT=unknown
ARG BUILD_TIME=unknown
ARG BUILD_ENV=unknown

# Inject as environment variables
ENV GIT_COMMIT=${GIT_COMMIT}
ENV BUILD_TIME=${BUILD_TIME}
ENV BUILD_ENV=${BUILD_ENV}

RUN npm install -g pnpm@${PNPM_VERSION}

WORKDIR /app

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/hsoa-appservice-arrive/dist ./dist
COPY --from=build /app/hsoa-appservice-arrive/package.json ./package.json

EXPOSE 3000
CMD ["node", "dist/main"]
```

**Apply to all service Dockerfiles:**
- `hsoa-appservice-arrive/Dockerfile`
- `hsoa-appservice-auth/Dockerfile`
- `hsoa-microservice-brokerage/Dockerfile`
- `hsoa-microservice-consumer/Dockerfile`
- `hsoa-microservice-messaging/Dockerfile`
- `hsoa-microservice-documents/Dockerfile`

---

### 1.2 Update GitHub Actions Workflows

Inject metadata during Docker build in CI/CD pipelines.

**Files to Update:**
- `.github/workflows/deploy-sandbox.yml`
- `.github/workflows/deploy-dev.yml`
- `.github/workflows/deploy-stage.yml`

**Changes:**

```yaml
# In build job, update docker build step:
- name: Build Docker Image
  run: |
    docker build \
      --build-arg GIT_COMMIT=${{ github.sha }} \
      --build-arg BUILD_TIME=$(date -u +"%Y-%m-%dT%H:%M:%SZ") \
      --build-arg BUILD_ENV=${{ env.ENVIRONMENT }} \
      -t ${{ env.ECR_REGISTRY }}/${{ env.ECR_REPOSITORY }}:${{ env.IMAGE_TAG }} \
      -f ${{ matrix.service }}/Dockerfile .
```

**Example Values Injected:**
- `GIT_COMMIT`: `a1b2c3d4e5f6g7h8` (full SHA from `${{ github.sha }}`)
- `BUILD_TIME`: `2026-01-05T14:30:00Z` (ISO 8601 UTC)
- `BUILD_ENV`: `dev`, `sandbox`, or `stage`

---

## Phase 2: Enhance Health Library

### 2.1 Create Version Info Interface

**File**: `hsoa-library-health/src/types/version-info.interface.ts`

```typescript
/**
 * Version metadata for service identification
 */
export interface VersionInfo {
  /**
   * Service name from package.json
   * Example: "@hsoa/hsoa-appservice-arrive"
   */
  service: string;

  /**
   * Semantic version from package.json
   * Example: "0.0.1"
   */
  version: string;

  /**
   * Git commit SHA (injected at build time)
   * Example: "a1b2c3d4e5f6g7h8"
   */
  commit: string;

  /**
   * Build timestamp in ISO 8601 UTC format (injected at build time)
   * Example: "2026-01-05T14:30:00Z"
   */
  buildTime: string;

  /**
   * Environment where service is deployed
   * Example: "dev", "sandbox", "stage", "production"
   */
  environment: string;

  /**
   * Node.js runtime version
   * Example: "v22.0.0"
   */
  nodeVersion: string;
}
```

---

### 2.2 Create Version Service

**File**: `hsoa-library-health/src/version/version.service.ts`

```typescript
import { Injectable } from '@nestjs/common';
import { VersionInfo } from '../types/version-info.interface';

@Injectable()
export class VersionService {
  private readonly versionInfo: VersionInfo;

  constructor() {
    this.versionInfo = this.buildVersionInfo();
  }

  /**
   * Get complete version information
   */
  getVersionInfo(): VersionInfo {
    return this.versionInfo;
  }

  /**
   * Build version info from environment and package.json
   */
  private buildVersionInfo(): VersionInfo {
    // Read from package.json via process.env injected by Node.js
    const serviceName = process.env.npm_package_name || 'unknown';
    const version = process.env.npm_package_version || '0.0.1';

    // Read build-time metadata injected via Docker
    const commit = process.env.GIT_COMMIT || 'unknown';
    const buildTime = process.env.BUILD_TIME || 'unknown';
    const environment = process.env.BUILD_ENV || process.env.NODE_ENV || 'development';

    // Runtime information
    const nodeVersion = process.version;

    return {
      service: serviceName,
      version,
      commit,
      buildTime,
      environment,
      nodeVersion,
    };
  }

  /**
   * Get short version string for logging
   * Format: version+commit (e.g., "0.0.1+a1b2c3d4")
   */
  getVersionString(): string {
    const shortCommit = this.versionInfo.commit.substring(0, 8);
    return `${this.versionInfo.version}+${shortCommit}`;
  }
}
```

---

### 2.3 Update Health Controller

**File**: `hsoa-library-health/src/health/health.controller.ts`

**Before:**
```typescript
import { Controller, Get } from '@nestjs/common';
import { HealthCheck, HealthCheckService } from '@nestjs/terminus';

@Controller('health')
export class HealthController {
  constructor(private health: HealthCheckService) {}

  @Get()
  @HealthCheck()
  check() {
    return this.health.check([
      // health indicators...
    ]);
  }
}
```

**After:**
```typescript
import { Controller, Get } from '@nestjs/common';
import { HealthCheck, HealthCheckService, HealthCheckResult } from '@nestjs/terminus';
import { VersionService } from '../version/version.service';

@Controller('health')
export class HealthController {
  constructor(
    private health: HealthCheckService,
    private versionService: VersionService,
  ) {}

  @Get()
  @HealthCheck()
  async check(): Promise<HealthCheckResult & { version: any }> {
    const healthResult = await this.health.check([
      // existing health indicators...
    ]);

    // Append version info to health check response
    return {
      ...healthResult,
      version: this.versionService.getVersionInfo(),
    };
  }
}
```

**Response Example:**
```json
{
  "status": "ok",
  "info": {
    "database": {
      "status": "up"
    },
    "memory": {
      "status": "up",
      "heapUsed": 150000000,
      "heapTotal": 200000000,
      "rss": 300000000
    }
  },
  "error": {},
  "details": {
    "database": {
      "status": "up"
    },
    "memory": {
      "status": "up",
      "heapUsed": 150000000,
      "heapTotal": 200000000,
      "rss": 300000000
    }
  },
  "version": {
    "service": "@hsoa/hsoa-appservice-arrive",
    "version": "0.0.1",
    "commit": "a1b2c3d4e5f6g7h8",
    "buildTime": "2026-01-05T14:30:00Z",
    "environment": "dev",
    "nodeVersion": "v22.0.0"
  }
}
```

---

### 2.4 Update Health Module

**File**: `hsoa-library-health/src/health/health.module.ts`

```typescript
import { DynamicModule, Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { HttpModule } from '@nestjs/axios';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';
import { VersionService } from '../version/version.service';
import { HealthModuleOptions } from './health-options.interface';

@Module({})
export class HealthModule {
  static forRoot(options?: HealthModuleOptions): DynamicModule {
    return {
      module: HealthModule,
      imports: [TerminusModule, HttpModule],
      controllers: [HealthController],
      providers: [
        HealthService,
        VersionService,  // Add VersionService
        {
          provide: 'HEALTH_OPTIONS',
          useValue: options || {},
        },
      ],
      exports: [VersionService],  // Export for use in other modules
    };
  }

  static forRootAsync(options?: HealthModuleOptions): DynamicModule {
    return {
      module: HealthModule,
      imports: [TerminusModule, HttpModule],
      controllers: [HealthController],
      providers: [
        HealthService,
        VersionService,  // Add VersionService
        {
          provide: 'HEALTH_OPTIONS',
          useValue: options || {},
        },
      ],
      exports: [VersionService],  // Export for use in other modules
    };
  }
}
```

---

### 2.5 Update Package Exports

**File**: `hsoa-library-health/src/index.ts`

```typescript
// Health check exports
export * from './health/health.module';
export * from './health/health.service';
export * from './health/health.controller';
export * from './health/health-options.interface';

// Version info exports
export * from './version/version.service';
export * from './types/version-info.interface';
```

---

## Phase 3: Service Integration (No Changes Required!)

### 3.1 Verify Existing Usage

All services already use `HealthModule.forRootAsync()`. **No code changes needed** since version info is automatically included.

**Example (hsoa-appservice-arrive/src/app.module.ts):**
```typescript
import { HealthModule } from '@hsoa/hsoa-library-health';

@Module({
  imports: [
    HealthModule.forRootAsync({
      memory: {
        heapUsedThreshold: 200 * 1024 * 1024,
        rssThreshold: 400 * 1024 * 1024,
      },
      http: [
        { name: 'auth-service', url: 'http://auth:3001/health', timeout: 3000 },
        { name: 'brokerage-service', url: 'http://brokerage:3100/health', timeout: 3000 },
      ],
    }),
    // ... other modules
  ],
})
export class AppModule {}
```

**Result**: Health endpoint automatically returns version info after library rebuild.

---

### 3.2 Optional: Use Version Service in Application Startup

Services can optionally log version on startup.

**File**: `hsoa-appservice-arrive/src/main.ts`

```typescript
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { VersionService } from '@hsoa/hsoa-library-health';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Log version on startup
  const versionService = app.get(VersionService);
  const version = versionService.getVersionString();
  console.log(`🚀 Starting ${versionService.getVersionInfo().service} v${version}`);
  console.log(`📦 Environment: ${versionService.getVersionInfo().environment}`);
  console.log(`🔗 Commit: ${versionService.getVersionInfo().commit}`);

  await app.listen(3000);
  console.log(`✅ Application is running on: ${await app.getUrl()}`);
}

bootstrap();
```

**Console Output:**
```
🚀 Starting @hsoa/hsoa-appservice-arrive v0.0.1+a1b2c3d4
📦 Environment: dev
🔗 Commit: a1b2c3d4e5f6g7h8
✅ Application is running on: http://[::1]:3000
```

---

## Phase 4: Kubernetes Integration

### 4.1 Add Version Labels to Deployments

Update Helm chart templates to include version as Kubernetes labels.

**File**: `deploy/charts/arrive-apis/templates/deployment.yaml` (and similar for all services)

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ include "arrive-apis.fullname" . }}
  labels:
    {{- include "arrive-apis.labels" . | nindent 4 }}
    # Add version labels
    app.kubernetes.io/version: {{ .Values.image.tag | quote }}
    app.kubernetes.io/commit: {{ .Values.gitCommit | default "unknown" | quote }}
spec:
  template:
    metadata:
      labels:
        {{- include "arrive-apis.selectorLabels" . | nindent 8 }}
        # Add version labels to pods
        app.kubernetes.io/version: {{ .Values.image.tag | quote }}
        app.kubernetes.io/commit: {{ .Values.gitCommit | default "unknown" | quote }}
    spec:
      containers:
        - name: {{ .Chart.Name }}
          image: "{{ .Values.image.repository }}:{{ .Values.image.tag }}"
          # Version info already injected via Docker ENV
```

---

### 4.2 Update Helm Values

**File**: `deploy/charts/arrive-apis/values.yaml`

```yaml
image:
  repository: 589822094851.dkr.ecr.us-east-1.amazonaws.com/arrive-apis
  pullPolicy: IfNotPresent
  tag: "sandbox-a1b2c3d4"  # Set by CI/CD

# Git commit SHA (set by CI/CD)
gitCommit: "a1b2c3d4e5f6g7h8"
```

---

### 4.3 Update GitHub Actions to Pass Git Commit

**Files**: `.github/workflows/deploy-*.yml`

```yaml
# In deploy job:
- name: Deploy to Kubernetes
  run: |
    helm upgrade --install arrive-apis ./deploy/charts/arrive-apis \
      --namespace arrive-apis \
      --set image.tag=${{ env.IMAGE_TAG }} \
      --set gitCommit=${{ github.sha }} \
      --wait
```

---

### 4.4 Query Running Versions via kubectl

```bash
# Get all pods with version labels
kubectl get pods -n arrive-apis \
  -o custom-columns=NAME:.metadata.name,VERSION:.metadata.labels."app\.kubernetes\.io/version",COMMIT:.metadata.labels."app\.kubernetes\.io/commit"

# Output:
# NAME                            VERSION           COMMIT
# arrive-api-7f8d9c5b6-abc12      dev-a1b2c3d4      a1b2c3d4e5f6g7h8
# auth-service-6d7e8f9a5-def34    dev-a1b2c3d4      a1b2c3d4e5f6g7h8
```

---

## Phase 5: Testing

### 5.1 Unit Tests for VersionService

**File**: `hsoa-library-health/src/version/version.service.spec.ts`

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { VersionService } from './version.service';

describe('VersionService', () => {
  let service: VersionService;

  beforeEach(async () => {
    // Mock environment variables
    process.env.npm_package_name = '@hsoa/hsoa-appservice-arrive';
    process.env.npm_package_version = '0.0.1';
    process.env.GIT_COMMIT = 'a1b2c3d4e5f6g7h8';
    process.env.BUILD_TIME = '2026-01-05T14:30:00Z';
    process.env.BUILD_ENV = 'test';

    const module: TestingModule = await Test.createTestingModule({
      providers: [VersionService],
    }).compile();

    service = module.get<VersionService>(VersionService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return version info', () => {
    const versionInfo = service.getVersionInfo();

    expect(versionInfo.service).toBe('@hsoa/hsoa-appservice-arrive');
    expect(versionInfo.version).toBe('0.0.1');
    expect(versionInfo.commit).toBe('a1b2c3d4e5f6g7h8');
    expect(versionInfo.buildTime).toBe('2026-01-05T14:30:00Z');
    expect(versionInfo.environment).toBe('test');
    expect(versionInfo.nodeVersion).toBe(process.version);
  });

  it('should return version string with short commit', () => {
    const versionString = service.getVersionString();
    expect(versionString).toBe('0.0.1+a1b2c3d4');
  });

  it('should handle missing environment variables gracefully', () => {
    delete process.env.GIT_COMMIT;
    delete process.env.BUILD_TIME;

    // Create new instance to re-read env vars
    const newService = new VersionService();
    const versionInfo = newService.getVersionInfo();

    expect(versionInfo.commit).toBe('unknown');
    expect(versionInfo.buildTime).toBe('unknown');
  });
});
```

---

### 5.2 Integration Test for Health Endpoint

**File**: `hsoa-library-health/test/health.e2e-spec.ts`

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { HealthModule } from '../src/health/health.module';

describe('Health Endpoint (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.npm_package_name = '@hsoa/hsoa-library-health';
    process.env.npm_package_version = '0.0.1';
    process.env.GIT_COMMIT = 'test123456';
    process.env.BUILD_TIME = '2026-01-05T14:30:00Z';
    process.env.BUILD_ENV = 'test';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        HealthModule.forRootAsync({
          memory: {
            heapUsedThreshold: 150 * 1024 * 1024,
            rssThreshold: 300 * 1024 * 1024,
          },
        }),
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('/health (GET) should return health status and version', () => {
    return request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect((res) => {
        expect(res.body.status).toBe('ok');
        expect(res.body.version).toBeDefined();
        expect(res.body.version.service).toBe('@hsoa/hsoa-library-health');
        expect(res.body.version.version).toBe('0.0.1');
        expect(res.body.version.commit).toBe('test123456');
        expect(res.body.version.buildTime).toBe('2026-01-05T14:30:00Z');
        expect(res.body.version.environment).toBe('test');
        expect(res.body.version.nodeVersion).toMatch(/^v\d+\.\d+\.\d+$/);
      });
  });
});
```

---

### 5.3 Manual Testing Checklist

#### Local Development
- [ ] Start service with `pnpm run start:dev`
- [ ] Hit `http://localhost:3000/health`
- [ ] Verify version info shows:
  - `commit: "unknown"` (not in Docker)
  - `buildTime: "unknown"` (not in Docker)
  - `environment: "development"`
  - `version: "0.0.1"`

#### Docker Build
- [ ] Build Docker image with metadata:
  ```bash
  docker build \
    --build-arg GIT_COMMIT=$(git rev-parse HEAD) \
    --build-arg BUILD_TIME=$(date -u +"%Y-%m-%dT%H:%M:%SZ") \
    --build-arg BUILD_ENV=local \
    -t test-service:local .
  ```
- [ ] Run container: `docker run -p 3000:3000 test-service:local`
- [ ] Hit `http://localhost:3000/health`
- [ ] Verify version info shows actual commit SHA and build time

#### Deployed Environments
- [ ] Deploy to sandbox
- [ ] Check health endpoint: `curl https://sandbox.arrive-apis.com/health`
- [ ] Verify version matches deployed image tag
- [ ] Check kubectl labels match health endpoint
- [ ] Repeat for dev, stage environments

---

## Phase 6: Documentation

### 6.1 Update hsoa-library-health README

**File**: `hsoa-library-health/README.md`

Add section:

```markdown
## Version Information

The health check endpoint automatically includes version metadata:

```json
{
  "status": "ok",
  "version": {
    "service": "@hsoa/hsoa-appservice-arrive",
    "version": "0.0.1",
    "commit": "a1b2c3d4e5f6g7h8",
    "buildTime": "2026-01-05T14:30:00Z",
    "environment": "dev",
    "nodeVersion": "v22.0.0"
  }
}
```

### Configuration

Version information is automatically collected from:
- **service**: `package.json` name
- **version**: `package.json` version
- **commit**: `GIT_COMMIT` environment variable (injected via Docker build)
- **buildTime**: `BUILD_TIME` environment variable (injected via Docker build)
- **environment**: `BUILD_ENV` or `NODE_ENV` environment variable
- **nodeVersion**: Node.js `process.version`

### Using VersionService

You can access version info programmatically:

```typescript
import { VersionService } from '@hsoa/hsoa-library-health';

@Injectable()
export class MyService {
  constructor(private versionService: VersionService) {
    const version = this.versionService.getVersionString();
    console.log(`Running version: ${version}`);
  }
}
```
```

---

### 6.2 Update Root CLAUDE.md

**File**: `CLAUDE.md`

Add section:

```markdown
## Version Tracking

All services expose version information via the `/health` endpoint:

```bash
curl http://localhost:3000/health | jq .version
```

**Output:**
```json
{
  "service": "@hsoa/hsoa-appservice-arrive",
  "version": "0.0.1",
  "commit": "a1b2c3d4e5f6g7h8",
  "buildTime": "2026-01-05T14:30:00Z",
  "environment": "dev",
  "nodeVersion": "v22.0.0"
}
```

**Version Strategy (Pre-Production)**:
- All services at `0.0.1` until first production release
- Git commit SHA is source of truth for deployments
- Docker images tagged as `{env}-{short-sha}` (e.g., `dev-a1b2c3d4`)

**Kubernetes Labels**:
```bash
kubectl get pods -n arrive-apis -L app.kubernetes.io/version,app.kubernetes.io/commit
```
```

---

## Phase 7: Migration Timeline

### Week 1: Foundation
- [ ] Update all Dockerfiles with build args
- [ ] Update GitHub Actions workflows to inject metadata
- [ ] Implement VersionService in hsoa-library-health
- [ ] Update HealthController to include version info
- [ ] Write unit tests for VersionService

### Week 2: Integration & Testing
- [ ] Rebuild hsoa-library-health with version support
- [ ] Test locally with Docker build
- [ ] Deploy to sandbox environment
- [ ] Validate health endpoint returns version info
- [ ] Update Helm charts with version labels

### Week 3: Rollout & Documentation
- [ ] Deploy to dev environment
- [ ] Deploy to stage environment
- [ ] Update documentation (README, CLAUDE.md)
- [ ] Create runbook for querying versions
- [ ] Train team on version tracking

---

## Benefits

### Immediate Benefits
1. **Visibility**: See exactly what's running in each environment
2. **Traceability**: Link deployed services to git commits
3. **Debugging**: Quickly verify if latest code is deployed
4. **No Breaking Changes**: Enhances existing health endpoint
5. **Zero Manual Work**: Version info injected automatically by CI/CD

### Future Benefits
1. **Production Readiness**: Structure supports semantic versioning when needed
2. **Audit Trail**: Build time and commit provide deployment history
3. **Monitoring Integration**: Version info can be scraped by Prometheus/Grafana
4. **Incident Response**: Quickly identify versions during incidents

---

## Future Enhancements (Post v1.0.0)

When ready for production and semantic versioning:

### 1. Adopt Changesets for Version Management
```bash
pnpm add -Dw @changesets/cli
pnpm changeset init
```

### 2. Automated Version Bumping
- Developer runs `pnpm changeset` when making changes
- CI automatically bumps versions on merge to main
- Generates CHANGELOG.md automatically

### 3. Independent Service Versions
- Each service has own semantic version
- Libraries follow semantic versioning
- Breaking changes clearly communicated

### 4. Version Endpoint Enhancements
- Add `/version` endpoint for minimal response
- Include dependency versions (libraries used)
- Add deployment history

---

## Rollback Plan

If issues arise:

1. **Library Issue**: Revert `hsoa-library-health` changes
   - Version field is additive, no breaking changes
   - Services continue working without version info

2. **CI/CD Issue**: Remove build args from workflows
   - Version info will show "unknown" for commit/buildTime
   - Health checks still function normally

3. **Docker Issue**: Remove ENV from Dockerfiles
   - VersionService handles missing env vars gracefully
   - Falls back to "unknown" values

**No service downtime expected** - all changes are backward compatible.

---

## Success Metrics

### Acceptance Criteria
- [ ] All services return version info in `/health` response
- [ ] Git commit SHA matches deployed Docker image tag
- [ ] Build time is accurate (UTC timestamp)
- [ ] Environment matches deployment target (dev/sandbox/stage)
- [ ] Kubernetes labels include version and commit
- [ ] Health checks remain functional (no degradation)
- [ ] Documentation is complete and accurate

### Validation Commands
```bash
# Check health endpoint
curl http://localhost:3000/health | jq .version

# Check Kubernetes labels
kubectl get pods -n arrive-apis -o jsonpath='{range .items[*]}{.metadata.name}{"\t"}{.metadata.labels.app\.kubernetes\.io/version}{"\t"}{.metadata.labels.app\.kubernetes\.io/commit}{"\n"}{end}'

# Check Docker image metadata
docker inspect <image> | jq '.[0].Config.Env | map(select(. | startswith("GIT_COMMIT") or startswith("BUILD_TIME")))'
```

---

## Conclusion

This plan provides a **simple, non-invasive way** to add version tracking to all services using the existing health check infrastructure. By leveraging git SHA as the source of truth and injecting metadata at build time, we achieve full traceability without manual version management overhead.

The approach is **future-ready** for semantic versioning when the system reaches production maturity, while keeping pre-production development simple and automated.
