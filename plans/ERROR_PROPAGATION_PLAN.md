# Enhanced Error Propagation Between Microservices

**Status:** Planning
**Priority:** High
**Created:** 2025-12-19
**Author:** Claude Code

## Problem Statement

When microservice errors cross service boundaries via HTTP, important error details are lost. For example:

- `hsoa-microservice-documents` returns validation error: "signedAt is required"
- HTTP client in `hsoa-api-documents` catches error but loses detail
- `withMicroserviceErrorHandling` wraps it with generic message
- `AgreementService` sees: "Error creating Document Signer" instead of "signedAt is required"

This makes debugging extremely difficult and requires developers to trace through multiple services to understand the root cause.

## Goals

1. **Preserve error details** across service boundaries
2. **Standardize error format** across all microservices
3. **Improve logging** with structured error information
4. **Enable request correlation** across service calls
5. **Maintain backward compatibility** during rollout

## Solution Architecture

### Phase 1: Standardize Error Response Format

#### 1.1 Create Shared Error Response Model

**Location:** `hsoa-library-commons/src/errors/microservice-error.model.ts`

```typescript
export interface MicroserviceErrorResponse {
  statusCode: number;
  message: string;
  error: string; // HTTP error name (e.g., "Bad Request")
  timestamp: string;
  path: string;

  // Additional context
  details?: {
    field?: string;           // For validation errors
    constraint?: string;      // Validation constraint that failed
    validationErrors?: Array<{
      property: string;
      constraints: Record<string, string>;
      value?: any;
    }>;
    originalError?: string;   // Original error message from DB/external service
    stack?: string;           // Stack trace (dev only)
  };

  // Correlation for tracing
  requestId?: string;
  service: string;            // Which microservice returned this error
}
```

**Key Features:**
- Standard NestJS exception format
- `details` object for additional context
- `validationErrors` array for class-validator errors
- `originalError` for database/external service errors
- `requestId` for request correlation
- `service` identifier for multi-service debugging

#### 1.2 Create Global Exception Filter

**Location:** Each microservice (e.g., `hsoa-microservice-documents/src/filters/http-exception.filter.ts`)

```typescript
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  Logger,
} from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { ValidationError } from 'class-validator';
import { MicroserviceErrorResponse } from '@hsoa/hsoa-library-commons';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest();

    const errorResponse: MicroserviceErrorResponse = {
      statusCode: this.getStatusCode(exception),
      message: this.getMessage(exception),
      error: this.getErrorName(exception),
      timestamp: new Date().toISOString(),
      path: request.url,
      service: 'hsoa-microservice-documents', // Update per service
      details: this.getDetails(exception),
      requestId: request.headers['x-request-id'],
    };

    // Log full error server-side
    this.logError(exception, errorResponse);

    // Return sanitized error to client (no stack traces in production)
    const clientResponse = { ...errorResponse };
    if (process.env.NODE_ENV === 'production' && clientResponse.details?.stack) {
      delete clientResponse.details.stack;
    }

    response.status(errorResponse.statusCode).json(clientResponse);
  }

  private getStatusCode(exception: unknown): number {
    if (exception instanceof HttpException) {
      return exception.getStatus();
    }
    if (exception instanceof QueryFailedError) {
      return 400; // Bad Request for DB constraint violations
    }
    return 500; // Internal Server Error for unknown exceptions
  }

  private getMessage(exception: unknown): string {
    if (exception instanceof HttpException) {
      const response = exception.getResponse();
      return typeof response === 'string' ? response : (response as any).message;
    }
    if (exception instanceof Error) {
      return exception.message;
    }
    return 'Internal server error';
  }

  private getErrorName(exception: unknown): string {
    if (exception instanceof HttpException) {
      return exception.constructor.name;
    }
    if (exception instanceof QueryFailedError) {
      return 'DatabaseError';
    }
    return 'InternalServerError';
  }

  private getDetails(exception: unknown): MicroserviceErrorResponse['details'] {
    const details: MicroserviceErrorResponse['details'] = {};

    // Handle class-validator validation errors
    if (exception instanceof HttpException) {
      const response = exception.getResponse() as any;
      if (response.message && Array.isArray(response.message)) {
        details.validationErrors = response.message.map((msg: any) => ({
          property: msg.property || 'unknown',
          constraints: msg.constraints || { error: msg },
          value: msg.value,
        }));
      }
    }

    // Handle TypeORM query errors
    if (exception instanceof QueryFailedError) {
      details.originalError = exception.message;
      details.constraint = (exception as any).constraint;

      // Parse common database errors
      if (exception.message.includes('violates not-null constraint')) {
        const match = exception.message.match(/column "(\w+)" violates not-null constraint/);
        if (match) {
          details.field = match[1];
          details.validationErrors = [{
            property: match[1],
            constraints: { isRequired: `${match[1]} is required` },
          }];
        }
      }
    }

    // Include stack trace in development only
    if (process.env.NODE_ENV === 'development' && exception instanceof Error) {
      details.stack = exception.stack;
    }

    return Object.keys(details).length > 0 ? details : undefined;
  }

  private logError(exception: unknown, errorResponse: MicroserviceErrorResponse): void {
    const logContext = {
      requestId: errorResponse.requestId,
      path: errorResponse.path,
      statusCode: errorResponse.statusCode,
      message: errorResponse.message,
      details: errorResponse.details,
    };

    // Log at appropriate level
    if (errorResponse.statusCode >= 500) {
      this.logger.error(JSON.stringify(logContext, null, 2));
      if (exception instanceof Error) {
        this.logger.error(exception.stack);
      }
    } else if (errorResponse.statusCode >= 400) {
      this.logger.warn(JSON.stringify(logContext, null, 2));
    } else {
      this.logger.log(JSON.stringify(logContext, null, 2));
    }
  }
}
```

**Register in main.ts:**

```typescript
import { GlobalExceptionFilter } from './filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Register global exception filter
  app.useGlobalFilters(new GlobalExceptionFilter());

  await app.listen(3000);
}
```

---

### Phase 2: Enhanced HTTP Client Error Handling

#### 2.1 Create Microservice Error Class

**Location:** `hsoa-library-commons/src/errors/microservice-error.ts`

```typescript
import { MicroserviceErrorResponse } from './microservice-error.model';

export class MicroserviceError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly serviceName: string,
    message: string,
    public readonly details?: MicroserviceErrorResponse['details'],
    public readonly originalResponse?: any,
    public readonly requestId?: string,
  ) {
    super(message);
    this.name = 'MicroserviceError';

    // Maintains proper stack trace in V8 environments
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, MicroserviceError);
    }
  }

  // Helper methods to check error type
  isValidationError(): boolean {
    return this.statusCode === 400 && !!this.details?.validationErrors;
  }

  isNotFoundError(): boolean {
    return this.statusCode === 404;
  }

  isServerError(): boolean {
    return this.statusCode >= 500;
  }

  // Get first validation error message
  getFirstValidationError(): string | undefined {
    if (!this.details?.validationErrors?.length) return undefined;

    const firstError = this.details.validationErrors[0];
    const constraint = Object.values(firstError.constraints)[0];
    return `${firstError.property}: ${constraint}`;
  }

  // Format for logging
  toLogFormat(): string {
    return JSON.stringify({
      service: this.serviceName,
      statusCode: this.statusCode,
      message: this.message,
      details: this.details,
      requestId: this.requestId,
    }, null, 2);
  }

  // Format for user-friendly display
  toUserMessage(): string {
    if (this.isValidationError()) {
      return this.getFirstValidationError() || this.message;
    }
    return this.message;
  }
}
```

#### 2.2 Update Base HTTP Client

**Location:** Each API package (e.g., `hsoa-api-documents/src/http/base-http-client.ts`)

```typescript
import { HttpService } from '@nestjs/axios';
import { AxiosError, AxiosResponse } from 'axios';
import { firstValueFrom } from 'rxjs';
import { MicroserviceError, MicroserviceErrorResponse } from '@hsoa/hsoa-library-commons';

export abstract class BaseHttpClient {
  constructor(
    protected readonly httpService: HttpService,
    protected readonly serviceName: string,
  ) {}

  protected async handleRequest<T>(
    request: () => Promise<AxiosResponse<T>>
  ): Promise<T> {
    try {
      const response = await request();
      return response.data;
    } catch (error) {
      throw this.transformError(error);
    }
  }

  private transformError(error: any): MicroserviceError {
    // Handle Axios errors (HTTP errors from microservice)
    if (this.isAxiosError(error) && error.response) {
      const responseData = error.response.data as MicroserviceErrorResponse;

      return new MicroserviceError(
        error.response.status,
        responseData.service || this.serviceName,
        responseData.message || error.message,
        responseData.details,
        error.response.data,
        responseData.requestId,
      );
    }

    // Network error or other non-HTTP error
    return new MicroserviceError(
      500,
      this.serviceName,
      error.message || 'Unknown error occurred',
      {
        originalError: error.message,
      },
    );
  }

  private isAxiosError(error: any): error is AxiosError {
    return error.isAxiosError === true;
  }
}
```

**Example usage in DocumentSignerClient:**

**Location:** `hsoa-api-documents/src/http/document-signer.client.ts`

```typescript
import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { BaseHttpClient } from './base-http-client';
import {
  CreateDocumentSignerRequest,
  CreateDocumentSignerResponse,
  GetDocumentSignersResponse,
  GetDocumentSignerResponse,
} from '../api/document-signers';

@Injectable()
export class DocumentSignerClient extends BaseHttpClient {
  constructor(httpService: HttpService) {
    super(httpService, 'hsoa-microservice-documents');
  }

  async create(
    request: CreateDocumentSignerRequest
  ): Promise<CreateDocumentSignerResponse> {
    return this.handleRequest(() =>
      this.httpService.axiosRef.post<CreateDocumentSignerResponse>(
        '/document-signers',
        request,
      )
    );
  }

  async findAll(): Promise<GetDocumentSignersResponse> {
    return this.handleRequest(() =>
      this.httpService.axiosRef.get<GetDocumentSignersResponse>(
        '/document-signers'
      )
    );
  }

  async findOne(id: string): Promise<GetDocumentSignerResponse> {
    return this.handleRequest(() =>
      this.httpService.axiosRef.get<GetDocumentSignerResponse>(
        `/document-signers/${id}`
      )
    );
  }

  async remove(id: string): Promise<void> {
    return this.handleRequest(() =>
      this.httpService.axiosRef.delete<void>(
        `/document-signers/${id}`
      )
    );
  }
}
```

---

### Phase 3: Improved Error Handling in App Services

#### 3.1 Enhanced withMicroserviceErrorHandling

**Location:** `hsoa-library-commons/src/utils/error-handling.util.ts`

```typescript
import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { MicroserviceError } from '../errors/microservice-error';

export async function withMicroserviceErrorHandling<T>(
  operation: () => Promise<T>,
  contextMessage: string,
  logger?: Logger,
  options?: {
    rethrowNotFound?: boolean; // If true, NotFoundException will be rethrown as-is
    rethrowValidation?: boolean; // If true, validation errors will be rethrown
  },
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    // Handle MicroserviceError with detailed logging
    if (error instanceof MicroserviceError) {
      const enhancedMessage = `${contextMessage}: ${error.message}`;

      // Log detailed error information
      if (logger) {
        logger.error(enhancedMessage);
        logger.error(`Service: ${error.serviceName}`);
        logger.error(`Status Code: ${error.statusCode}`);

        if (error.requestId) {
          logger.error(`Request ID: ${error.requestId}`);
        }

        if (error.details) {
          logger.error(`Details: ${JSON.stringify(error.details, null, 2)}`);
        }

        // Log validation errors in a user-friendly format
        if (error.isValidationError()) {
          logger.error('Validation Errors:');
          error.details?.validationErrors?.forEach(ve => {
            const constraints = Object.values(ve.constraints).join(', ');
            logger.error(`  - ${ve.property}: ${constraints}`);
          });
        }
      }

      // Re-throw appropriate exception based on status code
      if (error.isNotFoundError() && options?.rethrowNotFound) {
        throw new NotFoundException({
          message: enhancedMessage,
          originalError: error.message,
          service: error.serviceName,
          details: error.details,
        });
      }

      if (error.isValidationError() && options?.rethrowValidation) {
        throw new BadRequestException({
          message: enhancedMessage,
          originalError: error.message,
          service: error.serviceName,
          validationErrors: error.details?.validationErrors,
        });
      }

      // Default: throw BadRequestException with full context
      throw new BadRequestException({
        message: enhancedMessage,
        originalError: error.message,
        service: error.serviceName,
        statusCode: error.statusCode,
        details: error.details,
        requestId: error.requestId,
      });
    }

    // Handle standard NestJS exceptions
    if (error instanceof NotFoundException ||
        error instanceof BadRequestException) {
      if (logger) {
        logger.error(`${contextMessage}: ${error.message}`);
      }
      throw error;
    }

    // Handle unknown errors
    const message = error instanceof Error ? error.message : 'Unknown error';
    if (logger) {
      logger.error(`${contextMessage}: ${message}`);
      if (error instanceof Error && error.stack) {
        logger.error(error.stack);
      }
    }

    throw new InternalServerErrorException({
      message: contextMessage,
      originalError: message,
    });
  }
}
```

#### 3.2 Update AgreementService Usage

**Location:** `hsoa-appservice-arrive/src/modules/agreements/agreement.service.ts`

**Before:**
```typescript
await withMicroserviceErrorHandling<CreateDocumentSignerResponse>(
  () =>
    this.documentSignerClient.create({
      documentId: createDocumentResponse.id,
      partyId: buyerAgent.id,
      signerName: `${user.firstName} ${user.lastName}`,
      signerEmail: user.email,
      signerPhone: user.phone ?? '',
      signerRole: SignerRole.BUYER_AGENT,
      signerOrder: signerOrder++,
      createdBy: user.id,
    }),
  `Error creating Document Signer for transaction ID ${transactionId}`,
);
```

**After:**
```typescript
await withMicroserviceErrorHandling<CreateDocumentSignerResponse>(
  () =>
    this.documentSignerClient.create({
      documentId: createDocumentResponse.id,
      partyId: buyerAgent.id,
      signerName: `${user.firstName} ${user.lastName}`,
      signerEmail: user.email,
      signerPhone: user.phone ?? '',
      signerRole: SignerRole.BUYER_AGENT,
      signerOrder: signerOrder++,
      createdBy: user.id,
    }),
  `Error creating agent document signer`,
  this.logger, // Pass logger for detailed logging
);
```

**Outer catch block:**
```typescript
} catch (error) {
  this.logger.error(
    `[CreateDocumentAndSigners] Failed for transaction ${transactionId}`,
  );

  // MicroserviceError details are already logged by withMicroserviceErrorHandling
  // Just log the high-level context
  if (error instanceof BadRequestException) {
    const response = error.getResponse() as any;

    // Log summary for quick identification
    if (response.service) {
      this.logger.error(`Failed service: ${response.service}`);
    }

    if (response.validationErrors) {
      this.logger.error('This was a validation error - see details above');
    }
  }

  // Re-throw or handle based on business logic
  // For createDocumentAndSigners, we currently catch and continue
  // but with better error info, we might want to fail fast for validation errors
}
```

---

### Phase 4: Request Correlation

#### 4.1 Add Request ID Middleware

**Location:** Each microservice (e.g., `hsoa-microservice-documents/src/middleware/request-id.middleware.ts`)

```typescript
import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    // Use existing request ID or generate new one
    const requestId = (req.headers['x-request-id'] as string) || uuidv4();

    // Store in request headers
    req.headers['x-request-id'] = requestId;

    // Return in response headers
    res.setHeader('x-request-id', requestId);

    next();
  }
}
```

**Register in AppModule:**

```typescript
import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { RequestIdMiddleware } from './middleware/request-id.middleware';

@Module({
  // ... providers, imports, etc.
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(RequestIdMiddleware)
      .forRoutes('*'); // Apply to all routes
  }
}
```

#### 4.2 Forward Request ID in HTTP Clients

**Location:** API packages (update `BaseHttpClient`)

```typescript
export abstract class BaseHttpClient {
  constructor(
    protected readonly httpService: HttpService,
    protected readonly serviceName: string,
  ) {}

  protected getHeaders(additionalHeaders?: Record<string, string>): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...additionalHeaders,
    };

    // TODO: Forward request ID from current context
    // This requires AsyncLocalStorage or similar context management
    // For now, this is a placeholder for future implementation

    return headers;
  }

  protected async handleRequest<T>(
    request: () => Promise<AxiosResponse<T>>,
    headers?: Record<string, string>,
  ): Promise<T> {
    try {
      // If headers provided, merge with default headers
      if (headers && Object.keys(headers).length > 0) {
        // Implementation depends on how httpService is configured
        // This is a simplified example
      }

      const response = await request();
      return response.data;
    } catch (error) {
      throw this.transformError(error);
    }
  }
}
```

**Note:** Full request context propagation requires additional infrastructure like AsyncLocalStorage or a request-scoped service. This can be added in a future iteration.

---

## Implementation Order

### Week 1: Foundation
**Goal:** Create shared error models and utilities

- [ ] Create `MicroserviceErrorResponse` interface in `hsoa-library-commons`
- [ ] Create `MicroserviceError` class in `hsoa-library-commons`
- [ ] Create exception filter template with tests
- [ ] Update `withMicroserviceErrorHandling` utility
- [ ] Document new error handling patterns

**Deliverables:**
- PR with commons library updates
- Unit tests for error utilities
- Documentation in commons README

### Week 2: Microservices Error Handling
**Goal:** Standardize error responses from all microservices

- [ ] Implement `GlobalExceptionFilter` in `hsoa-microservice-documents`
- [ ] Register filter in main.ts
- [ ] Test error responses have proper format (manual testing)
- [ ] Roll out to `hsoa-microservice-brokerage`
- [ ] Roll out to `hsoa-microservice-messaging`
- [ ] Roll out to `hsoa-microservice-consumer`

**Deliverables:**
- PR for each microservice
- Integration test examples
- Before/after error response comparisons

### Week 3: API Client Updates
**Goal:** Transform errors properly in HTTP clients

- [ ] Create `BaseHttpClient` with error transformation
- [ ] Update `DocumentSignerClient` to extend base client
- [ ] Update all clients in `hsoa-api-documents`
- [ ] Add unit tests for error transformation
- [ ] Roll out to other API packages (`hsoa-api-brokerage`, etc.)

**Deliverables:**
- PR for each API package
- Unit tests achieving >80% coverage
- Migration guide for other API packages

### Week 4: App Services Integration
**Goal:** Use enhanced error handling in app services

- [ ] Update critical services in `hsoa-appservice-arrive`:
  - [ ] `AgreementService`
  - [ ] `ProfileService`
  - [ ] Other services that call multiple microservices
- [ ] Add logger parameter to `withMicroserviceErrorHandling` calls
- [ ] Test error scenarios in integration tests
- [ ] Update error handling in `hsoa-appservice-auth`

**Deliverables:**
- PR for each appservice
- Integration test coverage for error scenarios
- Updated logging showing detailed error context

### Week 5: Request Correlation & Polish
**Goal:** Add request correlation and final refinements

- [ ] Implement `RequestIdMiddleware` in all microservices
- [ ] Update base HTTP client to forward request IDs
- [ ] Add request ID to all log statements
- [ ] Integration testing across service boundaries
- [ ] Performance testing (ensure error handling doesn't add latency)
- [ ] Documentation updates

**Deliverables:**
- Request ID tracking working end-to-end
- Performance benchmark report
- Complete developer documentation
- Migration guide for future services

---

## Expected Outcomes

### Before Implementation

**Error in logs:**
```
[ERROR] Error creating Document Signer for transaction ID abc-123
```

**Developer experience:**
- No idea what actually failed
- Must check microservice logs separately
- No way to correlate requests
- Hard to debug validation errors

### After Implementation

**Error in logs:**
```
[ERROR] Error creating agent document signer: Validation failed
[ERROR] Service: hsoa-microservice-documents
[ERROR] Status Code: 400
[ERROR] Request ID: 550e8400-e29b-41d4-a716-446655440000
[ERROR] Details: {
  "validationErrors": [
    {
      "property": "signedAt",
      "constraints": {
        "isOptional": "signedAt must be a Date instance or null"
      },
      "value": undefined
    }
  ]
}
[ERROR] Validation Errors:
[ERROR]   - signedAt: signedAt must be a Date instance or null
```

**Developer experience:**
- Immediately know what validation failed
- Know which service returned the error
- Can correlate requests across services
- Clear path to fix the issue

---

## Testing Strategy

### Unit Tests
- [ ] Test `MicroserviceError` class methods
- [ ] Test `GlobalExceptionFilter` with different exception types
- [ ] Test `BaseHttpClient` error transformation
- [ ] Test `withMicroserviceErrorHandling` with various error scenarios

### Integration Tests
- [ ] Test error propagation through full service chain
- [ ] Test validation errors from microservice to appservice
- [ ] Test database constraint errors
- [ ] Test network errors
- [ ] Test request ID propagation

### Manual Testing
- [ ] Create document signer with missing required field
- [ ] Create document signer with invalid data
- [ ] Trigger database constraint violation
- [ ] Simulate microservice unavailability
- [ ] Verify error details in logs at each level

---

## Success Metrics

1. **Error Clarity:** Developers can identify root cause from appservice logs alone (90% of cases)
2. **Time to Debug:** Reduce time to identify issue from 15+ minutes to <5 minutes
3. **Request Correlation:** 100% of requests trackable across services via request ID
4. **Test Coverage:** >80% coverage for error handling code
5. **Performance:** <5ms overhead added by error handling

---

## Risks & Mitigation

### Risk 1: Breaking Changes
**Mitigation:**
- Maintain backward compatibility during rollout
- Use feature flags if needed
- Phase rollout one service at a time

### Risk 2: Performance Impact
**Mitigation:**
- Benchmark error handling overhead
- Use efficient JSON serialization
- Consider sampling detailed errors in high-traffic paths

### Risk 3: Information Leakage
**Mitigation:**
- Strip sensitive data from error details
- Remove stack traces in production
- Sanitize database error messages

### Risk 4: Increased Log Volume
**Mitigation:**
- Use structured logging
- Implement log levels appropriately
- Consider log sampling for high-volume errors

---

## Future Enhancements

1. **Async Context Propagation:** Use AsyncLocalStorage for automatic request ID propagation
2. **Error Analytics:** Aggregate error patterns for proactive monitoring
3. **Circuit Breaker Integration:** Enhance resilience patterns with detailed error info
4. **OpenTelemetry:** Integrate with distributed tracing
5. **Error Recovery Suggestions:** AI-powered suggestions based on error patterns

---

## References

- [NestJS Exception Filters](https://docs.nestjs.com/exception-filters)
- [NestJS Middleware](https://docs.nestjs.com/middleware)
- [Axios Error Handling](https://axios-http.com/docs/handling_errors)
- [TypeORM Error Handling](https://typeorm.io/error-handling)
- [Distributed Tracing Best Practices](https://opentelemetry.io/docs/concepts/observability-primer/)
