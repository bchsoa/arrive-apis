# Plan: Distributed Transactions & Saga Pattern

## Problem Statement

In a microservices architecture, you cannot use traditional ACID database transactions across HTTP service boundaries. This creates the **distributed transaction problem**:

### Example Scenario

**Creating an Agreement** requires coordinating writes across multiple services:

1. **Create User** in `hsoa-appservice-auth` → Returns `userId`
2. **Create Transaction** in `hsoa-microservice-brokerage` → Returns `transactionId`
3. **Create Buyer Party** in `hsoa-microservice-brokerage` → Links `userId` to `transactionId`
4. **Create Agent Party** in `hsoa-microservice-brokerage` → Links `agentId` to `transactionId`

**What happens if step 3 or 4 fails?**

- User exists but has no party association (orphaned data)
- Transaction exists but is incomplete (inconsistent state)
- How do we rollback the user and transaction creation?
- Traditional database transaction rollback doesn't work across HTTP calls

### Why Traditional Transactions Don't Work

```typescript
// ❌ This doesn't work across microservices
async createAgreement(request: CreateAgreementRequest) {
  await this.db.transaction(async (trx) => {
    const user = await this.userClient.create(request.user);     // Different DB!
    const party = await this.partyClient.create(request.party);  // Different DB!
    // If party fails, user is NOT rolled back
  });
}
```

Each microservice has its own database, and database transactions cannot span multiple databases accessed over HTTP.

### Consequences of Not Handling This

1. **Data Inconsistency**: Orphaned records, partial state
2. **Data Integrity Issues**: Foreign keys reference non-existent records
3. **User-Facing Errors**: "User created successfully" but operation actually failed
4. **Manual Cleanup**: Developers have to manually find and fix inconsistent data
5. **Scaling Problems**: As complexity grows, failure scenarios multiply

---

## Solution: Saga Pattern

A **Saga** is a sequence of local transactions where each transaction updates data within a single service. If a step fails, the saga executes **compensating transactions** to undo the previous successful steps.

### Two Saga Approaches

1. **Orchestration Saga**: A central coordinator tells each service what to do
2. **Choreography Saga**: Services listen to events and react independently

---

## Approach 1: Orchestration Saga (Recommended)

A central orchestrator service coordinates the saga and handles failures.

### Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Orchestrator                              │
│  (hsoa-appservice-arrive or new hsoa-library-saga)          │
│                                                              │
│  - Tracks saga state                                        │
│  - Coordinates service calls                                │
│  - Handles rollback on failure                              │
│  - Stores saga execution log                                │
└──────────────┬──────────────┬───────────────┬──────────────┘
               │              │               │
               v              v               v
      ┌─────────────┐  ┌──────────┐   ┌──────────┐
      │   Auth      │  │ Brokerage│   │ Brokerage│
      │   Service   │  │ Service  │   │ Service  │
      │             │  │          │   │          │
      │ CreateUser  │  │ CreateTx │   │CreateParty│
      │ DeleteUser  │  │ DeleteTx │   │DeleteParty│
      └─────────────┘  └──────────┘   └──────────┘
```

### Benefits

- **Centralized logic**: Easy to understand the full flow
- **Clear error handling**: Orchestrator knows the entire state
- **Easy debugging**: Single place to add logging and observability
- **State management**: Saga progress stored in one place
- **Testable**: Can mock service calls and test rollback scenarios

### Drawbacks

- **Single point of failure**: Orchestrator must be highly available
- **Coupling**: Orchestrator knows about all services
- **Performance**: Extra hop through orchestrator

---

## Approach 2: Choreography Saga (Event-Driven)

Services publish domain events, and other services react to those events.

### Architecture

```
┌─────────────┐    UserCreated     ┌──────────────┐
│   Auth      │───────event─────→  │  Brokerage   │
│   Service   │                    │  Service     │
└─────────────┘                    └──────┬───────┘
                                          │
                                   TransactionCreated
                                          │
                                          v
                                    ┌──────────────┐
                                    │  Brokerage   │
                                    │  Service     │
                                    │ (CreateParty)│
                                    └──────────────┘
```

### Benefits

- **Loose coupling**: Services don't know about each other
- **Independent scaling**: Each service scales independently
- **No central orchestrator**: No single point of failure

### Drawbacks

- **Complex debugging**: Flow is distributed across multiple services
- **Hard to track state**: No single place showing saga progress
- **Event ordering issues**: Race conditions if events arrive out of order
- **Circular dependencies**: Service A → Service B → Service A creates cycles

---

## Recommended Solution: Orchestration Saga with Compensating Transactions

For your codebase, **Orchestration Saga** is recommended because:

1. **Complexity**: You have 3-4 services in a transaction (manageable for orchestration)
2. **Debugging**: Centralized saga state makes debugging easier
3. **Testing**: Easier to write integration tests
4. **Team Size**: Smaller teams benefit from centralized logic
5. **Transaction Types**: Your transactions are relatively simple (CRUD operations)

---

## Phase 1: Design Saga State Machine

### 1.1 Define Saga Steps

For **CreateAgreement** saga:

```typescript
enum SagaStep {
  CREATE_USER = 'CREATE_USER',
  CREATE_TRANSACTION = 'CREATE_TRANSACTION',
  CREATE_BUYER_PARTY = 'CREATE_BUYER_PARTY',
  CREATE_AGENT_PARTY = 'CREATE_AGENT_PARTY',
  COMPLETE = 'COMPLETE',
}

enum SagaStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPENSATING = 'COMPENSATING',  // Rolling back
  FAILED = 'FAILED',
  COMPLETED = 'COMPLETED',
}
```

### 1.2 Define Compensating Actions

Each forward action has a corresponding compensating action:

| Forward Action | Compensating Action (Rollback) |
|----------------|-------------------------------|
| `createUser()` | `deleteUser(userId)` |
| `createTransaction()` | `deleteTransaction(transactionId)` |
| `createBuyerParty()` | `deleteParty(partyId)` |
| `createAgentParty()` | `deleteParty(partyId)` |

### 1.3 State Machine Definition

```typescript
interface SagaDefinition {
  steps: SagaStepDefinition[];
}

interface SagaStepDefinition {
  name: SagaStep;
  action: () => Promise<any>;            // Forward action
  compensate: (data: any) => Promise<void>; // Rollback action
}
```

---

## Phase 2: Create Saga Infrastructure

### 2.1 Create `hsoa-library-saga` Package

```bash
cd /Users/greggbolinger/Projects/hsoa/arrive-apis
nest new hsoa-library-saga
rm -rf hsoa-library-saga/.git
cp templates/library-package.json.tpl hsoa-library-saga/package.json
```

Update `package.json` name: `@hsoa/hsoa-library-saga`

### 2.2 Project Structure

```
hsoa-library-saga/
├── src/
│   ├── orchestrator/
│   │   ├── saga-orchestrator.service.ts  # Main orchestrator
│   │   └── saga-definition.builder.ts    # Fluent API for building sagas
│   ├── state/
│   │   ├── saga-state.entity.ts          # Database entity for saga state
│   │   ├── saga-state.repository.ts      # Repository
│   │   └── saga-execution-log.entity.ts  # Audit log of each step
│   ├── models/
│   │   ├── saga-context.ts               # Data passed between steps
│   │   └── saga-result.ts                # Success/failure result
│   ├── errors/
│   │   └── saga-error.ts                 # Custom error types
│   └── index.ts
├── package.json
├── tsconfig.json
└── README.md
```

### 2.3 Implement Saga Orchestrator

**Saga Context** (`saga-context.ts`):
```typescript
export class SagaContext {
  sagaId: string;
  data: Record<string, any> = {};
  completedSteps: string[] = [];
  currentStep?: string;

  set(key: string, value: any): void {
    this.data[key] = value;
  }

  get<T>(key: string): T {
    return this.data[key] as T;
  }

  addCompletedStep(stepName: string): void {
    this.completedSteps.push(stepName);
  }
}
```

**Saga Step** (`saga-definition.builder.ts`):
```typescript
export interface SagaStepConfig<TInput, TOutput> {
  name: string;
  action: (context: SagaContext, input: TInput) => Promise<TOutput>;
  compensate?: (context: SagaContext, output: TOutput) => Promise<void>;
  onError?: (error: Error, context: SagaContext) => Promise<void>;
}

export class SagaDefinitionBuilder {
  private steps: SagaStepConfig<any, any>[] = [];

  step<TInput, TOutput>(config: SagaStepConfig<TInput, TOutput>): this {
    this.steps.push(config);
    return this;
  }

  build(): SagaDefinition {
    return new SagaDefinition(this.steps);
  }
}

export class SagaDefinition {
  constructor(public readonly steps: SagaStepConfig<any, any>[]) {}
}
```

**Saga Orchestrator** (`saga-orchestrator.service.ts`):
```typescript
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomUUID } from 'crypto';

@Injectable()
export class SagaOrchestrator {
  private readonly logger = new Logger(SagaOrchestrator.name);

  constructor(
    @InjectRepository(SagaStateEntity)
    private sagaStateRepository: Repository<SagaStateEntity>,
  ) {}

  async execute<TInput, TResult>(
    sagaDefinition: SagaDefinition,
    input: TInput,
  ): Promise<SagaResult<TResult>> {
    const context = new SagaContext();
    context.sagaId = randomUUID();
    context.set('input', input);

    // Save initial saga state
    await this.saveSagaState(context, SagaStatus.IN_PROGRESS);

    try {
      // Execute each step sequentially
      for (const step of sagaDefinition.steps) {
        this.logger.log(`Executing step: ${step.name} [Saga: ${context.sagaId}]`);
        context.currentStep = step.name;

        try {
          // Execute the forward action
          const stepInput = context.get(step.name + '_input') || input;
          const stepOutput = await step.action(context, stepInput);

          // Store output for potential compensation
          context.set(step.name + '_output', stepOutput);
          context.addCompletedStep(step.name);

          // Save progress
          await this.saveSagaState(context, SagaStatus.IN_PROGRESS);

          this.logger.log(`Step completed: ${step.name} [Saga: ${context.sagaId}]`);
        } catch (error) {
          this.logger.error(
            `Step failed: ${step.name} [Saga: ${context.sagaId}]`,
            error,
          );

          // Call step-specific error handler if defined
          if (step.onError) {
            await step.onError(error as Error, context);
          }

          // Trigger compensation (rollback)
          await this.compensate(context, sagaDefinition);

          await this.saveSagaState(context, SagaStatus.FAILED, error as Error);

          return SagaResult.failure(error as Error, context);
        }
      }

      // All steps completed successfully
      await this.saveSagaState(context, SagaStatus.COMPLETED);

      this.logger.log(`Saga completed successfully [Saga: ${context.sagaId}]`);

      return SagaResult.success(context.get('result'), context);
    } catch (error) {
      // Unexpected error
      this.logger.error(`Saga execution failed [Saga: ${context.sagaId}]`, error);
      await this.saveSagaState(context, SagaStatus.FAILED, error as Error);
      return SagaResult.failure(error as Error, context);
    }
  }

  /**
   * Executes compensating transactions in reverse order
   */
  private async compensate(
    context: SagaContext,
    sagaDefinition: SagaDefinition,
  ): Promise<void> {
    this.logger.warn(`Starting compensation [Saga: ${context.sagaId}]`);
    await this.saveSagaState(context, SagaStatus.COMPENSATING);

    // Get completed steps in reverse order
    const completedSteps = [...context.completedSteps].reverse();

    for (const stepName of completedSteps) {
      const step = sagaDefinition.steps.find((s) => s.name === stepName);

      if (!step || !step.compensate) {
        this.logger.warn(
          `No compensation defined for step: ${stepName} [Saga: ${context.sagaId}]`,
        );
        continue;
      }

      try {
        this.logger.log(`Compensating step: ${stepName} [Saga: ${context.sagaId}]`);

        const stepOutput = context.get(stepName + '_output');
        await step.compensate(context, stepOutput);

        this.logger.log(`Compensation completed: ${stepName} [Saga: ${context.sagaId}]`);
      } catch (compensationError) {
        // Log but continue compensating other steps
        this.logger.error(
          `Compensation failed for step: ${stepName} [Saga: ${context.sagaId}]`,
          compensationError,
        );
        // In production, you might want to:
        // 1. Send alert to ops team
        // 2. Add to manual intervention queue
        // 3. Retry compensation with backoff
      }
    }

    this.logger.warn(`Compensation completed [Saga: ${context.sagaId}]`);
  }

  private async saveSagaState(
    context: SagaContext,
    status: SagaStatus,
    error?: Error,
  ): Promise<void> {
    const sagaState = new SagaStateEntity();
    sagaState.id = context.sagaId;
    sagaState.status = status;
    sagaState.currentStep = context.currentStep;
    sagaState.completedSteps = context.completedSteps;
    sagaState.data = context.data;
    sagaState.error = error?.message;
    sagaState.errorStack = error?.stack;
    sagaState.updatedAt = new Date();

    await this.sagaStateRepository.save(sagaState);
  }
}
```

**Saga Result** (`saga-result.ts`):
```typescript
export class SagaResult<T> {
  constructor(
    public readonly success: boolean,
    public readonly data?: T,
    public readonly error?: Error,
    public readonly context?: SagaContext,
  ) {}

  static success<T>(data: T, context: SagaContext): SagaResult<T> {
    return new SagaResult(true, data, undefined, context);
  }

  static failure<T>(error: Error, context: SagaContext): SagaResult<T> {
    return new SagaResult(false, undefined, error, context);
  }
}
```

### 2.4 Create Database Entities for Saga State

**Saga State Entity** (`saga-state.entity.ts`):
```typescript
import {
  Entity,
  Column,
  PrimaryColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('saga_states')
export class SagaStateEntity {
  @PrimaryColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 50 })
  status!: SagaStatus;

  @Column({ type: 'varchar', length: 100, nullable: true })
  currentStep?: string;

  @Column({ type: 'jsonb', default: [] })
  completedSteps!: string[];

  @Column({ type: 'jsonb', default: {} })
  data!: Record<string, any>;

  @Column({ type: 'text', nullable: true })
  error?: string;

  @Column({ type: 'text', nullable: true })
  errorStack?: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
```

**Migration**:
```sql
CREATE TABLE saga_states (
  id UUID PRIMARY KEY,
  status VARCHAR(50) NOT NULL,
  current_step VARCHAR(100),
  completed_steps JSONB DEFAULT '[]',
  data JSONB DEFAULT '{}',
  error TEXT,
  error_stack TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_saga_states_status ON saga_states(status);
CREATE INDEX idx_saga_states_created_at ON saga_states(created_at);
```

---

## Phase 3: Implement CreateAgreement Saga

### 3.1 Update `AgreementService` to Use Saga

**Before (No Saga)**:
```typescript
async create(request: CreateAgreementRequest): Promise<CreateAgreementResponse> {
  // ❌ If any step fails, previous steps are not rolled back
  const user = await this.userClient.create(request.buyer);
  const transaction = await this.transactionClient.create(request.transaction);
  const party = await this.partyClient.create({
    userId: user.id,
    transactionId: transaction.id,
    partyType: PartyType.BUYER,
  });

  return { id: transaction.id, userId: user.id };
}
```

**After (With Saga)**:
```typescript
import { SagaOrchestrator, SagaDefinitionBuilder } from '@hsoa/hsoa-library-saga';

@Injectable()
export class AgreementService {
  private createAgreementSaga: SagaDefinition;

  constructor(
    private readonly sagaOrchestrator: SagaOrchestrator,
    private readonly userClient: UserClient,
    private readonly transactionClient: BrokerageTransactionClient,
    private readonly partyClient: PartyClient,
  ) {
    // Define saga at initialization
    this.createAgreementSaga = new SagaDefinitionBuilder()
      .step({
        name: 'CREATE_USER',
        action: async (context, input: CreateAgreementRequest) => {
          const userResponse = await this.userClient.create({
            firstName: input.buyer.firstName,
            lastName: input.buyer.lastName,
            email: input.buyer.email,
            phone: input.buyer.phone,
            // ... other user fields
          });
          context.set('userId', userResponse.id);
          return userResponse;
        },
        compensate: async (context, output) => {
          const userId = context.get<string>('userId');
          await this.userClient.delete(userId);
        },
      })
      .step({
        name: 'CREATE_TRANSACTION',
        action: async (context, input: CreateAgreementRequest) => {
          const txResponse = await this.transactionClient.create({
            title: input.transaction.title,
            streetName: input.transaction.streetName,
            city: input.transaction.city,
            state: input.transaction.state,
            postalCode: input.transaction.postalCode,
            // ... other transaction fields
          });
          context.set('transactionId', txResponse.id);
          return txResponse;
        },
        compensate: async (context, output) => {
          const transactionId = context.get<string>('transactionId');
          await this.transactionClient.delete(transactionId);
        },
      })
      .step({
        name: 'CREATE_BUYER_PARTY',
        action: async (context, input: CreateAgreementRequest) => {
          const userId = context.get<string>('userId');
          const transactionId = context.get<string>('transactionId');

          const partyResponse = await this.partyClient.create({
            userId,
            transactionId,
            partyType: PartyType.BUYER,
            verified: true,
            enabled: true,
          });
          context.set('buyerPartyId', partyResponse.id);
          return partyResponse;
        },
        compensate: async (context, output) => {
          const partyId = context.get<string>('buyerPartyId');
          await this.partyClient.delete(partyId);
        },
      })
      .step({
        name: 'CREATE_AGENT_PARTY',
        action: async (context, input: CreateAgreementRequest) => {
          const agentId = context.get<string>('agentId');
          const transactionId = context.get<string>('transactionId');

          const partyResponse = await this.partyClient.create({
            userId: agentId,
            transactionId,
            partyType: PartyType.BUYER_AGENT,
            verified: true,
            enabled: true,
          });
          context.set('agentPartyId', partyResponse.id);
          context.set('result', { transactionId, userId: context.get('userId') });
          return partyResponse;
        },
        compensate: async (context, output) => {
          const partyId = context.get<string>('agentPartyId');
          await this.partyClient.delete(partyId);
        },
      })
      .build();
  }

  async create(request: CreateAgreementRequest): Promise<CreateAgreementResponse> {
    const result = await this.sagaOrchestrator.execute(
      this.createAgreementSaga,
      request,
    );

    if (!result.success) {
      throw new BadRequestException(
        `Failed to create agreement: ${result.error?.message}`,
      );
    }

    return result.data!;
  }
}
```

### 3.2 Add Delete Operations to HTTP Clients

All clients need delete/compensate operations:

**UserClient** (`hsoa-api-auth/src/http/user.client.ts`):
```typescript
async delete(userId: string): Promise<void> {
  await this.axios.delete(`/api/v1/users/${userId}`);
}
```

**BrokerageTransactionClient** (`hsoa-api-brokerage/src/http/brokerage-transaction.client.ts`):
```typescript
async delete(transactionId: string): Promise<void> {
  await this.axios.delete(`/api/v1/transactions/${transactionId}`);
}
```

**PartyClient** (`hsoa-api-brokerage/src/http/party.client.ts`):
```typescript
async delete(partyId: string): Promise<void> {
  await this.axios.delete(`/api/v1/parties/${partyId}`);
}
```

---

## Phase 4: Implement Idempotency

### Why Idempotency Matters

If a saga step retries (due to network issues or transient failures), you need to ensure:
1. **Create operations** don't create duplicates
2. **Delete operations** don't fail if resource is already deleted

### 4.1 Idempotent Create Operations

**Option 1: Idempotency Keys** (Recommended)

Client sends a unique key with each create request:

```typescript
interface CreateUserRequest {
  // ... existing fields
  idempotencyKey?: string;  // Client-generated UUID
}

@Injectable()
export class UsersService {
  async create(request: CreateUserRequest): Promise<CreateUserResponse> {
    // Check if this request was already processed
    if (request.idempotencyKey) {
      const existing = await this.userRepository.findOne({
        where: { idempotencyKey: request.idempotencyKey },
      });

      if (existing) {
        // Request already processed, return existing result
        return { id: existing.id };
      }
    }

    // Create new user
    const user = new AuthUserEntity();
    user.idempotencyKey = request.idempotencyKey;
    // ... set other fields
    await this.userRepository.save(user);

    return { id: user.id };
  }
}
```

Add `idempotency_key` column to all entities:
```sql
ALTER TABLE auth_users ADD COLUMN idempotency_key VARCHAR(255) UNIQUE;
ALTER TABLE brokerage_transactions ADD COLUMN idempotency_key VARCHAR(255) UNIQUE;
ALTER TABLE parties ADD COLUMN idempotency_key VARCHAR(255) UNIQUE;

CREATE UNIQUE INDEX idx_users_idempotency_key ON auth_users(idempotency_key) WHERE idempotency_key IS NOT NULL;
```

**Option 2: Natural Keys**

Use business-unique identifiers (e.g., email for users):

```typescript
async create(request: CreateUserRequest): Promise<CreateUserResponse> {
  // Try to find existing user by email
  const existing = await this.userRepository.findOne({
    where: { email: request.email },
  });

  if (existing) {
    return { id: existing.id };
  }

  // Create new user
  // ...
}
```

### 4.2 Idempotent Delete Operations

Delete should succeed even if resource is already deleted:

```typescript
async remove(id: string): Promise<void> {
  const user = await this.userRepository.findOne({ where: { id } });

  if (!user) {
    // Already deleted or never existed - treat as success
    return;
  }

  // Soft delete
  user.deleted = true;
  user.deletedAt = new Date();
  await this.userRepository.save(user);
}
```

---

## Phase 5: Advanced Features

### 5.1 Saga Recovery (Resume Failed Sagas)

Store saga state in database, allowing recovery after crashes:

```typescript
async resumeSaga(sagaId: string): Promise<void> {
  const sagaState = await this.sagaStateRepository.findOne({ where: { id: sagaId } });

  if (!sagaState || sagaState.status === SagaStatus.COMPLETED) {
    return;
  }

  // Recreate context from saved state
  const context = new SagaContext();
  context.sagaId = sagaState.id;
  context.data = sagaState.data;
  context.completedSteps = sagaState.completedSteps;

  // Resume from current step
  const saga = this.getSagaDefinition(sagaState.sagaType);
  const remainingSteps = saga.steps.filter(
    (s) => !context.completedSteps.includes(s.name),
  );

  // Continue execution...
}
```

### 5.2 Timeout Handling

Add timeouts to saga steps:

```typescript
.step({
  name: 'CREATE_USER',
  timeout: 5000, // 5 seconds
  action: async (context, input) => {
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Step timeout')), 5000),
    );

    const actionPromise = this.userClient.create(input);

    return Promise.race([actionPromise, timeoutPromise]);
  },
  compensate: async (context, output) => {
    // ...
  },
})
```

### 5.3 Parallel Steps

Execute independent steps in parallel:

```typescript
.parallelSteps([
  {
    name: 'CREATE_BUYER_PARTY',
    action: async (context, input) => { /* ... */ },
    compensate: async (context, output) => { /* ... */ },
  },
  {
    name: 'CREATE_AGENT_PARTY',
    action: async (context, input) => { /* ... */ },
    compensate: async (context, output) => { /* ... */ },
  },
])
```

### 5.4 Manual Intervention Queue

For compensation failures that require human intervention:

```typescript
@Entity('saga_manual_interventions')
export class ManualInterventionEntity {
  @PrimaryColumn('uuid')
  id!: string;

  @Column('uuid')
  sagaId!: string;

  @Column('varchar')
  stepName!: string;

  @Column('text')
  reason!: string;

  @Column('jsonb')
  context!: any;

  @Column({ type: 'boolean', default: false })
  resolved!: boolean;

  @CreateDateColumn()
  createdAt!: Date;
}
```

When compensation fails:
```typescript
catch (compensationError) {
  await this.manualInterventionRepository.save({
    id: randomUUID(),
    sagaId: context.sagaId,
    stepName,
    reason: compensationError.message,
    context: context.data,
  });

  // Send alert to ops team
  await this.alertService.sendAlert({
    severity: 'HIGH',
    message: `Saga compensation failed: ${stepName}`,
    sagaId: context.sagaId,
  });
}
```

---

## Phase 6: Testing

### 6.1 Unit Tests

Test saga execution and compensation:

```typescript
describe('CreateAgreementSaga', () => {
  it('should execute all steps successfully', async () => {
    const result = await sagaOrchestrator.execute(createAgreementSaga, validRequest);

    expect(result.success).toBe(true);
    expect(mockUserClient.create).toHaveBeenCalledTimes(1);
    expect(mockTransactionClient.create).toHaveBeenCalledTimes(1);
    expect(mockPartyClient.create).toHaveBeenCalledTimes(2);
  });

  it('should compensate when transaction creation fails', async () => {
    mockTransactionClient.create.mockRejectedValueOnce(new Error('DB Error'));

    const result = await sagaOrchestrator.execute(createAgreementSaga, validRequest);

    expect(result.success).toBe(false);
    expect(mockUserClient.delete).toHaveBeenCalledTimes(1); // User rollback
    expect(mockTransactionClient.delete).not.toHaveBeenCalled(); // Never created
  });

  it('should compensate when party creation fails', async () => {
    mockPartyClient.create.mockRejectedValueOnce(new Error('Validation Error'));

    const result = await sagaOrchestrator.execute(createAgreementSaga, validRequest);

    expect(result.success).toBe(false);
    expect(mockUserClient.delete).toHaveBeenCalledTimes(1);
    expect(mockTransactionClient.delete).toHaveBeenCalledTimes(1);
  });

  it('should handle idempotency on retry', async () => {
    const idempotencyKey = randomUUID();
    const request = { ...validRequest, idempotencyKey };

    // First call succeeds
    await sagaOrchestrator.execute(createAgreementSaga, request);

    // Second call with same key returns existing result
    const result = await sagaOrchestrator.execute(createAgreementSaga, request);

    expect(result.success).toBe(true);
    expect(mockUserClient.create).toHaveBeenCalledTimes(1); // Not called again
  });
});
```

### 6.2 Integration Tests

Test real HTTP calls with test databases:

```typescript
describe('CreateAgreementSaga (Integration)', () => {
  it('should create agreement end-to-end', async () => {
    const result = await request(app.getHttpServer())
      .post('/api/v1/agreements')
      .send(validRequest);

    expect(result.status).toBe(201);

    // Verify all entities exist
    const user = await userRepository.findOne({ where: { id: result.body.userId } });
    const transaction = await transactionRepository.findOne({ where: { id: result.body.transactionId } });
    const parties = await partyRepository.find({ where: { transaction: { id: transaction.id } } });

    expect(user).toBeDefined();
    expect(transaction).toBeDefined();
    expect(parties).toHaveLength(2);
  });

  it('should rollback on failure', async () => {
    // Force party creation to fail
    jest.spyOn(partyClient, 'create').mockRejectedValueOnce(new Error('Test error'));

    const result = await request(app.getHttpServer())
      .post('/api/v1/agreements')
      .send(validRequest);

    expect(result.status).toBe(400);

    // Verify nothing was persisted
    const users = await userRepository.find();
    const transactions = await transactionRepository.find();
    const parties = await partyRepository.find();

    expect(users).toHaveLength(0);
    expect(transactions).toHaveLength(0);
    expect(parties).toHaveLength(0);
  });
});
```

---

## Phase 7: Monitoring & Observability

### 7.1 Saga Dashboard

Create endpoints to monitor saga health:

```typescript
@Controller('/api/v1/admin/sagas')
export class SagaAdminController {
  @Get('/active')
  async getActiveSagas(): Promise<SagaStateEntity[]> {
    return this.sagaStateRepository.find({
      where: { status: In([SagaStatus.IN_PROGRESS, SagaStatus.COMPENSATING]) },
      order: { createdAt: 'DESC' },
    });
  }

  @Get('/failed')
  async getFailedSagas(): Promise<SagaStateEntity[]> {
    return this.sagaStateRepository.find({
      where: { status: SagaStatus.FAILED },
      order: { createdAt: 'DESC' },
      take: 100,
    });
  }

  @Get('/:sagaId')
  async getSagaDetails(@Param('sagaId') sagaId: string): Promise<SagaStateEntity> {
    return this.sagaStateRepository.findOneOrFail({ where: { id: sagaId } });
  }

  @Post('/:sagaId/retry')
  async retrySaga(@Param('sagaId') sagaId: string): Promise<void> {
    await this.sagaOrchestrator.resumeSaga(sagaId);
  }
}
```

### 7.2 Metrics

Track saga performance:

```typescript
// Prometheus metrics
const sagaDurationHistogram = new promClient.Histogram({
  name: 'saga_duration_seconds',
  help: 'Saga execution duration',
  labelNames: ['saga_type', 'status'],
});

const sagaCompensationCounter = new promClient.Counter({
  name: 'saga_compensations_total',
  help: 'Total saga compensations',
  labelNames: ['saga_type', 'step'],
});

// In orchestrator
const timer = sagaDurationHistogram.startTimer();
// ... execute saga
timer({ saga_type: 'create_agreement', status: result.success ? 'success' : 'failed' });
```

### 7.3 Alerting

Alert on anomalies:

```typescript
// Alert on high compensation rate
if (compensationRate > 0.05) {  // 5%
  await this.alertService.sendAlert({
    severity: 'HIGH',
    message: `High saga compensation rate: ${compensationRate * 100}%`,
    metric: 'saga_compensation_rate',
  });
}

// Alert on stuck sagas
const stuckSagas = await this.sagaStateRepository.find({
  where: {
    status: SagaStatus.IN_PROGRESS,
    updatedAt: LessThan(new Date(Date.now() - 60000)), // 1 minute old
  },
});

if (stuckSagas.length > 0) {
  await this.alertService.sendAlert({
    severity: 'MEDIUM',
    message: `${stuckSagas.length} stuck sagas detected`,
  });
}
```

---

## Trade-offs & Considerations

### Orchestration vs Choreography

| Aspect | Orchestration | Choreography |
|--------|--------------|--------------|
| **Complexity** | Lower (centralized) | Higher (distributed) |
| **Coupling** | Higher (knows all services) | Lower (event-driven) |
| **Debugging** | Easier (single place) | Harder (distributed flow) |
| **Scalability** | Orchestrator is bottleneck | Services scale independently |
| **Failure Handling** | Explicit in orchestrator | Implicit in event handlers |
| **Recommended For** | Small to medium systems (3-10 services) | Large systems (10+ services) |

**Recommendation**: Start with **Orchestration** for your use case.

### Eventual Consistency

Sagas introduce **eventual consistency**:
- During saga execution, data is temporarily inconsistent
- Between step 1 and step 2, user exists but has no party
- Clients must handle intermediate states

**Mitigations**:
1. Make sagas fast (< 1 second)
2. Use saga state to mark records as "pending"
3. Hide incomplete records from end users

### Compensation Limitations

Compensation cannot undo everything:
- **Sending emails**: Can't unsend
- **External API calls**: May not support rollback
- **Distributed state**: Eventual consistency means brief inconsistency windows

**Mitigations**:
1. Mark records as "pending" until saga completes
2. Use status fields to track completion state
3. Design compensating actions to be "close enough" (e.g., mark user as "inactive" instead of deleting)

---

## Migration Strategy

### Step 1: Add Saga Infrastructure (Phase 2)
- Create `hsoa-library-saga` package
- Add database tables for saga state
- No impact on existing services

### Step 2: Add Delete Operations (Phase 3.2)
- Add delete endpoints to all microservices
- Implement soft deletes (set `deleted = true`)
- Test independently

### Step 3: Convert One Operation (Phase 3.1)
- Start with `createAgreement` saga
- Run in parallel with old code (feature flag)
- Compare results

### Step 4: Add Idempotency (Phase 4)
- Add `idempotency_key` columns
- Update create operations
- Test retry scenarios

### Step 5: Rollout to Production
- Monitor saga state table
- Track compensation rates
- Tune timeouts and retries

### Step 6: Expand to Other Operations
- `updateAgreement`, `deleteAgreement`
- Other multi-service workflows

---

## Configuration

### Environment Variables

```env
# Saga Configuration
SAGA_TIMEOUT_MS=30000              # Max saga execution time
SAGA_STEP_TIMEOUT_MS=5000          # Max step execution time
SAGA_RETRY_ATTEMPTS=3              # Retry failed steps
SAGA_RETRY_DELAY_MS=1000           # Delay between retries
SAGA_CLEANUP_INTERVAL_MS=3600000   # Clean up old saga state (1 hour)
SAGA_KEEP_COMPLETED_DAYS=7         # Keep completed sagas for 7 days
```

---

## Expected Outcomes

### Before Saga

```
Request: Create Agreement
├── Create User → Success (user_123)
├── Create Transaction → Fails
└── Result: ❌ User orphaned in database
```

### After Saga

```
Request: Create Agreement
├── Create User → Success (user_123)
├── Create Transaction → Fails
├── Compensate: Delete User (user_123) → Success
└── Result: ✅ Clean rollback, no orphaned data
```

### Benefits

1. **Data Consistency**: No orphaned records
2. **Reliability**: Automatic rollback on failures
3. **Observability**: Saga state table shows all transactions
4. **Debuggability**: Clear audit trail of what happened
5. **Testability**: Easy to test failure scenarios
6. **Scalability**: Pattern works as system grows

---

## Additional Resources

- [Saga Pattern (Microsoft)](https://docs.microsoft.com/en-us/azure/architecture/reference-architectures/saga/saga)
- [Microservices Patterns by Chris Richardson](https://microservices.io/patterns/data/saga.html)
- [Designing Data-Intensive Applications by Martin Kleppmann](https://dataintensive.net/) (Chapter 9: Consistency and Consensus)

---

## Summary

The Saga pattern solves the distributed transaction problem by:
1. **Breaking transactions into steps** with forward and compensating actions
2. **Tracking state** in a database for recovery
3. **Orchestrating execution** through a central coordinator
4. **Rolling back** on failure by executing compensations in reverse order
5. **Ensuring idempotency** so retries are safe

This approach provides **eventual consistency** while maintaining **data integrity** across microservice boundaries.
