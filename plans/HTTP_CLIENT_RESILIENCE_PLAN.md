# Plan: HTTP Client Resilience & Performance Improvements

## Problem Statement

The current microservice HTTP client implementation has several reliability and performance issues:

1. **No Retry Logic**: Transient failures (network blips, temporary service unavailability) cause immediate errors
2. **No Circuit Breaker**: When a service is down, we continue making failing requests
3. **Sequential Calls**: Operations like `findOne()` make 4 sequential HTTP calls (transaction → parties → buyer user → agent user)
4. **N+1 Query Problem**: `findAll()` loops through transactions making 2 HTTP calls per transaction
5. **No Timeout Configuration**: Calls could hang indefinitely
6. **No Caching**: Repeated calls for the same data (e.g., user details)
7. **Limited Observability**: No metrics on failure rates, retry attempts, or latency

## Proposed Solution

Implement a resilience layer using industry-standard patterns:
- **Retry with exponential backoff** for transient failures
- **Circuit breaker** to prevent cascading failures
- **Parallel requests** where dependencies allow
- **Request batching** for bulk operations
- **Configurable timeouts** per service/operation
- **Optional caching** for frequently accessed data
- **Metrics/observability** for monitoring

---

## Phase 1: Add Dependencies

### 1.1 Update pnpm Catalog

Add resilience libraries to `pnpm-workspace.yaml`:

```yaml
catalogs:
  default:
    axios-retry: ^4.5.0           # Retry logic for axios
    cockatiel: ^3.2.1             # Circuit breaker, retry, timeout policies
    p-map: ^7.0.2                 # Controlled parallel execution
    '@nestjs/cache-manager': ^2.2.2  # NestJS caching
    cache-manager: ^5.7.6         # Cache manager core
```

### 1.2 Install Dependencies

```bash
pnpm install -w
```

---

## Phase 2: Create Resilience Library

### 2.1 Create `hsoa-library-resilience` Package

```bash
cd /Users/greggbolinger/Projects/hsoa/arrive-apis
nest new hsoa-library-resilience
rm -rf hsoa-library-resilience/.git
cp templates/library-package.json.tpl hsoa-library-resilience/package.json
```

Update `package.json` name: `@hsoa/hsoa-library-resilience`

### 2.2 Project Structure

```
hsoa-library-resilience/
├── src/
│   ├── policies/
│   │   ├── retry.policy.ts           # Retry configuration
│   │   ├── circuit-breaker.policy.ts # Circuit breaker configuration
│   │   ├── timeout.policy.ts         # Timeout configuration
│   │   └── policy.factory.ts         # Combines policies
│   ├── http/
│   │   ├── resilient-http.client.ts  # Base HTTP client with resilience
│   │   └── axios.config.ts           # Axios instance with interceptors
│   ├── cache/
│   │   ├── cache.module.ts           # NestJS cache module
│   │   ├── cache.decorator.ts        # Cache decorator for methods
│   │   └── cache.config.ts           # Cache configuration
│   ├── batch/
│   │   ├── batch-request.service.ts  # Batches multiple requests
│   │   └── dataloader.adapter.ts     # DataLoader pattern for batching
│   ├── metrics/
│   │   ├── metrics.service.ts        # Tracks retry attempts, failures
│   │   └── health-indicator.ts       # Circuit breaker health checks
│   └── index.ts
├── package.json
├── tsconfig.json
└── README.md
```

### 2.3 Implement Core Policies

**Retry Policy** (`retry.policy.ts`):
```typescript
import { Policy, retry, handleType } from 'cockatiel';
import { AxiosError } from 'axios';

export interface RetryConfig {
  maxAttempts: number;
  initialDelayMs: number;
  maxDelayMs: number;
  backoffMultiplier: number;
}

export function createRetryPolicy(config: RetryConfig): Policy {
  return retry(handleType(AxiosError, isRetryableError), {
    maxAttempts: config.maxAttempts,
    backoff: new ExponentialBackoff({
      initialDelay: config.initialDelayMs,
      maxDelay: config.maxDelayMs,
      exponent: config.backoffMultiplier,
    }),
  });
}

// Retry only on network errors and 5xx status codes
function isRetryableError(error: AxiosError): boolean {
  if (!error.response) return true; // Network error
  const status = error.response.status;
  return status >= 500 && status < 600;
}
```

**Circuit Breaker Policy** (`circuit-breaker.policy.ts`):
```typescript
import { circuitBreaker, Policy, handleType } from 'cockatiel';
import { AxiosError } from 'axios';

export interface CircuitBreakerConfig {
  failureThreshold: number;      // Open after N failures
  successThreshold: number;       // Close after N successes
  halfOpenAfterMs: number;        // Try again after N ms
}

export function createCircuitBreakerPolicy(
  config: CircuitBreakerConfig,
): Policy {
  return circuitBreaker(handleType(AxiosError), {
    failureThreshold: config.failureThreshold,
    successThreshold: config.successThreshold,
    halfOpenAfter: config.halfOpenAfterMs,
  });
}
```

**Timeout Policy** (`timeout.policy.ts`):
```typescript
import { timeout, Policy } from 'cockatiel';

export interface TimeoutConfig {
  timeoutMs: number;
}

export function createTimeoutPolicy(config: TimeoutConfig): Policy {
  return timeout(config.timeoutMs);
}
```

**Policy Factory** (`policy.factory.ts`):
```typescript
import { Policy, wrap } from 'cockatiel';
import { createRetryPolicy, RetryConfig } from './retry.policy';
import { createCircuitBreakerPolicy, CircuitBreakerConfig } from './circuit-breaker.policy';
import { createTimeoutPolicy, TimeoutConfig } from './timeout.policy';

export interface ResiliencePolicyConfig {
  retry?: RetryConfig;
  circuitBreaker?: CircuitBreakerConfig;
  timeout?: TimeoutConfig;
}

export function createResiliencePolicy(
  config: ResiliencePolicyConfig,
): Policy {
  const policies: Policy[] = [];

  if (config.timeout) {
    policies.push(createTimeoutPolicy(config.timeout));
  }

  if (config.retry) {
    policies.push(createRetryPolicy(config.retry));
  }

  if (config.circuitBreaker) {
    policies.push(createCircuitBreakerPolicy(config.circuitBreaker));
  }

  return wrap(...policies);
}
```

### 2.4 Implement Resilient HTTP Client

**Base HTTP Client** (`resilient-http.client.ts`):
```typescript
import { Injectable } from '@nestjs/common';
import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import { Policy } from 'cockatiel';
import { createResiliencePolicy, ResiliencePolicyConfig } from '../policies/policy.factory';

@Injectable()
export abstract class ResilientHttpClient {
  protected readonly axios: AxiosInstance;
  protected readonly policy: Policy;

  constructor(
    protected readonly baseURL: string,
    protected readonly policyConfig: ResiliencePolicyConfig,
  ) {
    this.axios = axios.create({ baseURL });
    this.policy = createResiliencePolicy(policyConfig);
  }

  protected async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    return this.policy.execute(async () => {
      const response = await this.axios.get<T>(url, config);
      return response.data;
    });
  }

  protected async post<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    return this.policy.execute(async () => {
      const response = await this.axios.post<T>(url, data, config);
      return response.data;
    });
  }

  // ... put, patch, delete methods
}
```

### 2.5 Implement Caching

**Cache Module** (`cache.module.ts`):
```typescript
import { Module, DynamicModule } from '@nestjs/common';
import { CacheModule as NestCacheModule } from '@nestjs/cache-manager';

export interface CacheConfig {
  ttl: number;        // Time to live in seconds
  max: number;        // Max items in cache
}

@Module({})
export class ResilienceCacheModule {
  static forRoot(config: CacheConfig): DynamicModule {
    return {
      module: ResilienceCacheModule,
      imports: [
        NestCacheModule.register({
          ttl: config.ttl,
          max: config.max,
        }),
      ],
      exports: [NestCacheModule],
    };
  }
}
```

**Cache Decorator** (`cache.decorator.ts`):
```typescript
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject } from '@nestjs/common';
import { Cache } from 'cache-manager';

export function Cacheable(keyPrefix: string, ttl: number) {
  const injectCache = Inject(CACHE_MANAGER);

  return function (
    target: any,
    propertyKey: string,
    descriptor: PropertyDescriptor,
  ) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      const cache: Cache = this.cache;
      const cacheKey = `${keyPrefix}:${JSON.stringify(args)}`;

      const cached = await cache.get(cacheKey);
      if (cached) return cached;

      const result = await originalMethod.apply(this, args);
      await cache.set(cacheKey, result, ttl);
      return result;
    };

    injectCache(target, 'cache');
  };
}
```

### 2.6 Implement Request Batching

**Batch Request Service** (`batch-request.service.ts`):
```typescript
import { Injectable } from '@nestjs/common';
import pMap from 'p-map';

@Injectable()
export class BatchRequestService {
  /**
   * Executes multiple async operations in parallel with concurrency control
   * @param items - Array of items to process
   * @param mapper - Function to execute for each item
   * @param concurrency - Max parallel requests (default: 5)
   */
  async parallel<T, R>(
    items: T[],
    mapper: (item: T) => Promise<R>,
    concurrency = 5,
  ): Promise<R[]> {
    return pMap(items, mapper, { concurrency });
  }

  /**
   * Batches requests by ID and deduplicates
   */
  async batchByKey<T, R>(
    keys: T[],
    fetcher: (keys: T[]) => Promise<Map<T, R>>,
    batchSize = 10,
  ): Promise<Map<T, R>> {
    const uniqueKeys = [...new Set(keys)];
    const results = new Map<T, R>();

    for (let i = 0; i < uniqueKeys.length; i += batchSize) {
      const batch = uniqueKeys.slice(i, i + batchSize);
      const batchResults = await fetcher(batch);
      batchResults.forEach((value, key) => results.set(key, value));
    }

    return results;
  }
}
```

### 2.7 Export All Components

**Index** (`index.ts`):
```typescript
// Policies
export * from './policies/retry.policy';
export * from './policies/circuit-breaker.policy';
export * from './policies/timeout.policy';
export * from './policies/policy.factory';

// HTTP
export * from './http/resilient-http.client';

// Cache
export * from './cache/cache.module';
export * from './cache/cache.decorator';

// Batch
export * from './batch/batch-request.service';
```

---

## Phase 3: Update Existing HTTP Clients

### 3.1 Update `hsoa-api-brokerage` HTTP Clients

**Update `PartyClient`**:
```typescript
import { Injectable } from '@nestjs/common';
import { ResilientHttpClient } from '@hsoa/hsoa-library-resilience';
import { ConfigService } from '@hsoa/hsoa-library-config';

@Injectable()
export class PartyClient extends ResilientHttpClient {
  constructor(configService: ConfigService) {
    const baseURL = configService.get('services.brokerage.url');
    const policyConfig = {
      retry: {
        maxAttempts: 3,
        initialDelayMs: 100,
        maxDelayMs: 2000,
        backoffMultiplier: 2,
      },
      circuitBreaker: {
        failureThreshold: 5,
        successThreshold: 2,
        halfOpenAfterMs: 10000,
      },
      timeout: {
        timeoutMs: 5000,
      },
    };

    super(baseURL, policyConfig);
  }

  async findByTransactionId(transactionId: string): Promise<GetPartiesResponse> {
    return this.get<GetPartiesResponse>(`/api/v1/parties?transactionId=${transactionId}`);
  }

  // ... other methods
}
```

**Similar updates for**:
- `BrokerageTransactionClient`
- `CompanyClient`
- `UserClient` (in hsoa-api-auth)

### 3.2 Add Resilience Configuration to Environment

**Update `configuration.ts.tpl`**:
```typescript
export default () => ({
  // ... existing config
  resilience: {
    retry: {
      maxAttempts: parseInt(process.env.RETRY_MAX_ATTEMPTS) || 3,
      initialDelayMs: parseInt(process.env.RETRY_INITIAL_DELAY_MS) || 100,
      maxDelayMs: parseInt(process.env.RETRY_MAX_DELAY_MS) || 2000,
      backoffMultiplier: parseFloat(process.env.RETRY_BACKOFF_MULTIPLIER) || 2,
    },
    circuitBreaker: {
      failureThreshold: parseInt(process.env.CIRCUIT_BREAKER_FAILURE_THRESHOLD) || 5,
      successThreshold: parseInt(process.env.CIRCUIT_BREAKER_SUCCESS_THRESHOLD) || 2,
      halfOpenAfterMs: parseInt(process.env.CIRCUIT_BREAKER_HALF_OPEN_AFTER_MS) || 10000,
    },
    timeout: {
      timeoutMs: parseInt(process.env.HTTP_TIMEOUT_MS) || 5000,
    },
  },
});
```

**Update `.env` templates**:
```env
# HTTP Client Resilience
RETRY_MAX_ATTEMPTS=3
RETRY_INITIAL_DELAY_MS=100
RETRY_MAX_DELAY_MS=2000
RETRY_BACKOFF_MULTIPLIER=2
CIRCUIT_BREAKER_FAILURE_THRESHOLD=5
CIRCUIT_BREAKER_SUCCESS_THRESHOLD=2
CIRCUIT_BREAKER_HALF_OPEN_AFTER_MS=10000
HTTP_TIMEOUT_MS=5000
```

---

## Phase 4: Optimize AgreementService

### 4.1 Parallelize `findOne()` Calls

**Current (4 sequential calls)**:
```typescript
// 1. Get transaction (200ms)
const transaction = await this.transactionClient.findOne(transactionId);
// 2. Get parties (200ms)
const parties = await this.partyClient.findByTransactionId(transactionId);
// 3. Get buyer user (200ms)
const buyerUser = await this.userClient.findOne(buyerParty.userId);
// 4. Get agent user (200ms)
const agentUser = await this.userClient.findOne(agentParty.userId);
// Total: ~800ms
```

**Optimized (parallel where possible)**:
```typescript
// Execute transaction and parties in parallel
const [transactionResponse, partiesResponse] = await Promise.all([
  this.transactionClient.findOne(transactionId),
  this.partyClient.findByTransactionId(transactionId),
]);

// Extract buyer and agent IDs
const buyerParty = partiesResponse.parties.find(p => p.partyType === PartyType.BUYER);
const agentParty = partiesResponse.parties.find(p => p.partyType === PartyType.BUYER_AGENT);

// Fetch both users in parallel
const [buyerUser, agentUser] = await Promise.all([
  this.userClient.findOne(buyerParty.userId),
  this.userClient.findOne(agentParty.userId),
]);
// Total: ~400ms (50% faster)
```

### 4.2 Optimize `findAll()` N+1 Problem

**Current**:
```typescript
for (const transaction of transactions) {
  const parties = await this.partyClient.findByTransactionId(transaction.id);
  const buyerUser = await this.userClient.findOne(buyerParty.userId);
  const agentUser = await this.userClient.findOne(agentParty.userId);
}
// 100 transactions = 300 sequential HTTP calls!
```

**Optimized (batch processing)**:
```typescript
import { BatchRequestService } from '@hsoa/hsoa-library-resilience';

constructor(
  private readonly batchService: BatchRequestService,
  // ... other services
) {}

async findAll(): Promise<GetAgreementsResponse> {
  const transactionsResponse = await this.transactionClient.findAll();

  // Process transactions in parallel (max 5 concurrent)
  const agreements = await this.batchService.parallel(
    transactionsResponse.transactions,
    (transaction) => this.buildAgreementFromTransaction(transaction),
    5, // concurrency limit
  );

  return { agreements };
}
```

**Even better - batch user fetches**:
```typescript
async findAll(): Promise<GetAgreementsResponse> {
  const transactionsResponse = await this.transactionClient.findAll();

  // Get all parties for all transactions in parallel
  const allPartiesMap = await this.batchService.parallel(
    transactionsResponse.transactions,
    async (tx) => ({
      transactionId: tx.id,
      parties: await this.partyClient.findByTransactionId(tx.id),
    }),
    10,
  );

  // Extract all unique user IDs
  const userIds = new Set<string>();
  allPartiesMap.forEach(({ parties }) => {
    parties.forEach(p => userIds.add(p.userId));
  });

  // Fetch all users in one batch (if API supports it)
  // OR fetch in parallel with controlled concurrency
  const usersMap = await this.fetchUsersBatch([...userIds]);

  // Build agreements with cached user data
  return this.buildAgreementsFromCache(transactionsResponse.transactions, allPartiesMap, usersMap);
}
```

### 4.3 Add Caching for User Data

Users don't change frequently, so cache them:

```typescript
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject } from '@nestjs/common';
import { Cache } from 'cache-manager';

@Injectable()
export class AgreementService {
  constructor(
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    // ... other deps
  ) {}

  private async getUserWithCache(userId: string): Promise<User> {
    const cacheKey = `user:${userId}`;
    const cached = await this.cacheManager.get<User>(cacheKey);

    if (cached) return cached;

    const userResponse = await this.userClient.findOne(userId);
    await this.cacheManager.set(cacheKey, userResponse.user, 300); // 5 min TTL
    return userResponse.user;
  }
}
```

---

## Phase 5: Add Health Checks

### 5.1 Create Circuit Breaker Health Indicator

**In `hsoa-library-resilience/src/metrics/health-indicator.ts`**:
```typescript
import { Injectable } from '@nestjs/common';
import { HealthIndicator, HealthIndicatorResult, HealthCheckError } from '@nestjs/terminus';
import { CircuitBreakerPolicy } from '../policies/circuit-breaker.policy';

@Injectable()
export class CircuitBreakerHealthIndicator extends HealthIndicator {
  private circuitBreakers: Map<string, CircuitBreakerPolicy> = new Map();

  register(name: string, breaker: CircuitBreakerPolicy) {
    this.circuitBreakers.set(name, breaker);
  }

  async check(): Promise<HealthIndicatorResult> {
    const results: Record<string, any> = {};

    for (const [name, breaker] of this.circuitBreakers) {
      const state = breaker.state; // 'closed', 'open', 'half-open'
      results[name] = {
        state,
        healthy: state !== 'open',
      };
    }

    const allHealthy = Object.values(results).every((r: any) => r.healthy);

    if (!allHealthy) {
      throw new HealthCheckError('Circuit breakers unhealthy', results);
    }

    return this.getStatus('circuit-breakers', true, results);
  }
}
```

### 5.2 Add to Health Check Endpoint

```typescript
import { Controller, Get } from '@nestjs/common';
import { HealthCheck, HealthCheckService } from '@nestjs/terminus';
import { CircuitBreakerHealthIndicator } from '@hsoa/hsoa-library-resilience';

@Controller('health')
export class HealthController {
  constructor(
    private health: HealthCheckService,
    private circuitBreaker: CircuitBreakerHealthIndicator,
  ) {}

  @Get()
  @HealthCheck()
  check() {
    return this.health.check([
      () => this.circuitBreaker.check(),
    ]);
  }
}
```

---

## Phase 6: Testing

### 6.1 Unit Tests for Policies

Test retry, circuit breaker, and timeout policies in isolation.

### 6.2 Integration Tests for HTTP Clients

Mock downstream services to simulate:
- Transient failures (should retry and succeed)
- Persistent failures (should open circuit breaker)
- Timeouts (should abort after configured duration)

### 6.3 Load Testing

Use tools like `k6` or `artillery` to verify:
- Circuit breaker prevents cascading failures
- Retry logic handles transient errors
- Performance improvements from parallelization

---

## Phase 7: Documentation

### 7.1 Update CLAUDE.md

Add section on using resilience patterns:
```markdown
## HTTP Client Resilience

All HTTP clients extend `ResilientHttpClient` which provides:
- Automatic retry with exponential backoff
- Circuit breaker to prevent cascading failures
- Configurable timeouts
- Request metrics

Configuration via environment variables (see .env.example).
```

### 7.2 Create README for hsoa-library-resilience

Document all features, configuration options, and examples.

### 7.3 Add Runbook for Circuit Breaker Events

Document what to do when circuit breakers open in production.

---

## Expected Outcomes

### Performance Improvements
- **findOne()**: 50% faster (400ms vs 800ms) via parallelization
- **findAll()**: 80% faster (2s vs 10s for 100 transactions) via batching
- **Cache hit rate**: 70%+ for user lookups

### Reliability Improvements
- **Transient failure handling**: 3 retries with backoff (99.9% success rate)
- **Cascading failure prevention**: Circuit breaker opens after 5 consecutive failures
- **No hanging requests**: All requests timeout after 5 seconds

### Observability
- Health endpoint shows circuit breaker states
- Logs show retry attempts and circuit breaker events
- Metrics track success/failure rates per service

---

## Migration Strategy

### Step 1: Create Library (Phases 1-2)
No impact on existing services.

### Step 2: Update One Client (Phase 3)
Start with `UserClient` - lowest risk, highest cache benefit.

### Step 3: Update One Service (Phase 4)
Optimize `AgreementService.findOne()` first (simpler than findAll).

### Step 4: Rollout Incrementally
- Monitor metrics and logs
- Tune retry/circuit breaker thresholds
- Expand to other services

### Step 5: Add Advanced Features
- Request batching
- Caching
- Health checks

---

## Configuration Reference

### Default Values (Recommended for Production)

```typescript
{
  retry: {
    maxAttempts: 3,              // Retry up to 3 times
    initialDelayMs: 100,         // Start with 100ms delay
    maxDelayMs: 2000,            // Cap at 2 seconds
    backoffMultiplier: 2,        // Double delay each retry
  },
  circuitBreaker: {
    failureThreshold: 5,         // Open after 5 failures
    successThreshold: 2,         // Close after 2 successes
    halfOpenAfterMs: 10000,      // Try again after 10 seconds
  },
  timeout: {
    timeoutMs: 5000,             // 5 second timeout
  },
  cache: {
    ttl: 300,                    // 5 minutes
    max: 1000,                   // Max 1000 items
  },
}
```

### Per-Environment Overrides

**Development**:
- Lower retry attempts (faster feedback)
- Shorter circuit breaker recovery (easier testing)
- Verbose logging

**Production**:
- Higher retry attempts (handle transient failures)
- Longer circuit breaker recovery (prevent flapping)
- Minimal logging

---

## Dependencies

- `cockatiel` - Policy-based resilience (retry, circuit breaker, timeout)
- `axios-retry` - Alternative/simpler retry (optional)
- `p-map` - Controlled parallelism
- `@nestjs/cache-manager` - Caching
- `@nestjs/terminus` - Health checks

## Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Aggressive retries overload downstream | High | Use exponential backoff, circuit breaker |
| Cache staleness | Medium | Low TTL (5 min), invalidate on updates |
| Parallel requests exhaust connections | Medium | Limit concurrency (5-10 parallel) |
| Circuit breaker opens unnecessarily | Low | Tune thresholds based on metrics |

---

## Future Enhancements

1. **Request Deduplication**: If same request is made twice, return same promise
2. **Bulkhead Pattern**: Isolate thread pools per service
3. **Fallback Responses**: Return cached/default data when service is down
4. **Distributed Tracing**: OpenTelemetry integration
5. **GraphQL DataLoader**: For more sophisticated batching
