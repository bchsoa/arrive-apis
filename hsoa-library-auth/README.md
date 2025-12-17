# hsoa-library-auth

Authentication library providing JWT authentication strategy, guards, and request-scoped authentication context for NestJS applications.

## Features

- JWT authentication strategy using AWS Cognito
- JWT authentication guards (required and optional)
- Request-scoped authentication context using AsyncLocalStorage
- Middleware for populating authentication context
- Access authenticated user from anywhere in your services

## Table of Contents

- [Installation](#installation)
- [Authentication Context](#authentication-context)
- [Generating Cognito Tokens](#generating-cognito-tokens)

---

## Installation

This library is already installed as a workspace package. Import the `AuthModule` in your application:

```typescript
import { AuthModule } from '@hsoa/hsoa-library-auth';

@Module({
  imports: [AuthModule],
})
export class AppModule {}
```

---

## Authentication Context

The authentication context feature allows you to access the authenticated user from anywhere in your services without explicitly passing the user through method parameters. This is similar to Spring Security's `SecurityContextHolder`.

### How It Works

The library uses Node.js's `AsyncLocalStorage` to maintain request-scoped authentication context. When a request is authenticated via JWT, the user information is stored in the async context and remains accessible throughout the entire request lifecycle, including all nested async operations.

### Setup

#### 1. Apply the Middleware

Apply the `AuthContextMiddleware` in your module to populate the authentication context for each request:

```typescript
import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { AuthContextMiddleware } from '@hsoa/hsoa-library-auth';

@Module({
  imports: [/* your imports */],
  providers: [/* your providers */],
})
export class YourModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(AuthContextMiddleware)
      .forRoutes('*');  // Apply to all routes
  }
}
```

**Note:** The middleware should be applied in modules that handle HTTP requests (e.g., feature modules with controllers). It doesn't need to be applied in the root `AppModule` unless you want it to apply to all routes globally.

#### 2. Add AuthContextService to Providers

Ensure `AuthContextService` is available in your module's providers:

```typescript
import { AuthContextService } from '@hsoa/hsoa-library-auth';

@Module({
  imports: [
    // Only modules go here
    BrokerageApiModule,
    AuthApiModule,
  ],
  providers: [
    // Services go here
    YourService,
    AuthContextService,  // Add this
  ],
})
export class YourModule {}
```

**Important:** `AuthContextService` is a **service**, not a module, so it must be in the `providers` array, **not** the `imports` array.

### Usage in Services

Once configured, inject `AuthContextService` into any service to access the authenticated user:

```typescript
import { Injectable } from '@nestjs/common';
import { AuthContextService } from '@hsoa/hsoa-library-auth';

@Injectable()
export class AgreementService {
  constructor(
    private readonly authContext: AuthContextService,
    // ... other dependencies
  ) {}

  async create(request: CreateAgreementRequest) {
    // Access the authenticated user
    const user = this.authContext.getUser();
    const userId = this.authContext.getUserId();
    const email = this.authContext.getEmail();
    const roles = this.authContext.getRoles();

    if (!user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // Use the user information
    console.log(`Creating agreement for user: ${user.email}`);

    // ... rest of your logic
  }
}
```

### Usage in Controllers (Optional)

You can also use the `@CurrentUser()` decorator in controllers:

```typescript
import { Controller, Post, Body } from '@nestjs/common';
import { CurrentUser } from '@hsoa/hsoa-library-auth';
import { User } from '@hsoa/hsoa-api-auth';

@Controller('agreements')
export class AgreementController {
  @Post()
  async create(
    @Body() request: CreateAgreementRequest,
    @CurrentUser() user?: User,
  ) {
    // User is automatically extracted from the authentication context
    console.log(`User ${user?.email} is creating an agreement`);

    return this.agreementService.create(request);
  }
}
```

### AuthContextService API

The `AuthContextService` provides the following methods:

- **`getUser(): User | undefined`** - Returns the full authenticated user object (includes `user.id` = database UUID)
- **`getSub(): string | undefined`** - Returns the user's Cognito `sub` (subject identifier from JWT)
- **`getEmail(): string | undefined`** - Returns the user's email address
- **`getRoles(): string[]`** - Returns the user's Cognito groups/roles (empty array if none)

**Important**: Use `getUser().id` for database lookups (e.g., Agent.userId), and `getSub()` for Cognito-specific operations.

### Example: Complete Setup

Here's a complete example of setting up authentication context in a feature module:

```typescript
import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { AuthContextService, AuthContextMiddleware } from '@hsoa/hsoa-library-auth';
import { AuthApiModule } from '@hsoa/hsoa-api-auth';
import { YourService } from './your.service';
import { YourController } from './your.controller';

@Module({
  imports: [
    AuthApiModule,  // Provides UserClient for looking up users
  ],
  controllers: [YourController],
  providers: [
    YourService,
    AuthContextService,  // Add the service
  ],
})
export class YourModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(AuthContextMiddleware)
      .forRoutes('*');
  }
}
```

### Benefits

1. **No Parameter Drilling**: Access user information without passing it through multiple layers
2. **Cleaner Code**: Service methods don't need user parameters cluttering the signature
3. **Request-Scoped**: Each request maintains its own isolated context
4. **Async-Safe**: Works correctly across all async operations (Promises, async/await)
5. **Automatic Cleanup**: Context is automatically cleaned up when the request completes

### Comparison with Parameter Passing

**Without AuthContext (Parameter Drilling):**
```typescript
// Controller
async create(@Body() request: CreateRequest, @Req() req: Request) {
  const user = req.user;
  return this.service.create(request, user);
}

// Service
async create(request: CreateRequest, user: User) {
  return this.helperService.doSomething(request, user);
}

// Helper Service
async doSomething(request: CreateRequest, user: User) {
  // Finally use the user...
}
```

**With AuthContext:**
```typescript
// Controller
async create(@Body() request: CreateRequest) {
  return this.service.create(request);  // No user parameter!
}

// Service
async create(request: CreateRequest) {
  const user = this.authContext.getUser();  // Access from anywhere!
  return this.helperService.doSomething(request);
}

// Helper Service
async doSomething(request: CreateRequest) {
  const user = this.authContext.getUser();  // Still accessible!
}
```

---

## Generating Cognito Tokens

### Generating a valid Token based on current Cognito config.

#### install aws cli 
`brew install awscli`

#### Setup local aws config
Create a `.aws` folder in your home directory. Create two files: `config` and `credentials` in the `.aws` folder.
Put the following in `config`

```
[default]
region=us-east-1
output=json
```

Put the following in `credentials`

```
[<your_pu_id_PowerUserAccess]
aws_access_key_id=<access key id>
aws_secret_access_key=<secret access key>
aws_session_token=<session token>
```
You can copy/paste this info from the AWS access portal by clicking on `Access keys`

Login to aws from the cli which will added session auth info into config for you
`aws login`

#### Generate the SECRET_HASH
`echo -n <COGNITO_USERNAME(UUID)><CLIENT_ID> | openssl sha256 -binary -mac HMAC -macopt key:<CLIENT_SECRET> | base64`
Copy the result

#### Auth against Cognito
```
aws cognito-idp initiate-auth \
    --auth-flow USER_PASSWORD_AUTH \
    --client-id <CLIENT_ID> \
    --auth-parameters USERNAME=<COGNITO_USERNAME(UUID)>,PASSWORD='<PASSWORD>',SECRET_HASH=<SECRET_HASH_FROM_ABOVE>
```
