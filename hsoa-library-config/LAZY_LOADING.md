# Lazy-Loading Configuration

## Overview

The configuration system in `hsoa-library-config` uses lazy-loading for optional features like Cognito authentication. This means services only need to provide environment variables for the features they actually use.

## How It Works

### Before (Eager Loading)
Previously, ALL services required Cognito environment variables at startup, even if they didn't use authentication:

```typescript
// ConfigLoader would fail at startup if COGNITO_* vars were missing
const rawConfig = {
  cognito: {
    userPoolId: EnvLoader.getString('COGNITO_USER_POOL_ID'), // ❌ Required!
    clientId: EnvLoader.getString('COGNITO_APP_CLIENT_ID'),   // ❌ Required!
    region: EnvLoader.getString('COGNITO_REGION'),            // ❌ Required!
  }
};
```

### After (Lazy Loading)
Now, Cognito configuration is only loaded and validated when `getCognito()` is called:

```typescript
// ConfigService.getCognito() - only validates when called
getCognito(): CognitoConfig {
  if (this.cognitoConfig) {
    return this.cognitoConfig; // Return cached config
  }

  // Only load and validate when first called
  const rawConfig = {
    userPoolId: EnvLoader.getString('COGNITO_USER_POOL_ID'), // ✅ Only required if you call getCognito()
    // ...
  };

  this.cognitoConfig = ConfigValidator.validateOrExit(CognitoSchema, rawConfig, 'Cognito');
  return this.cognitoConfig;
}
```

## Benefits

### 1. Services Only Need What They Use
- **Messaging Service**: No authentication → No Cognito env vars needed ✅
- **Documents Service**: No authentication → No Cognito env vars needed ✅
- **Brokerage Service**: Uses authentication → Cognito env vars required ✅

### 2. Clear Error Messages
When a service tries to use a feature without the required env vars, you get a clear error:

```bash
# Service calls getCognito() but env vars are missing:
Error: Environment variable COGNITO_USER_POOL_ID is required
  at ConfigService.getCognito()
```

### 3. Fail-Fast When Needed
Services that use authentication (via `hsoa-library-auth`) will fail immediately when they try to set up the JWT strategy, not at some random point later.

## Usage Patterns

### Service That Needs Cognito

```typescript
// app.module.ts
import { AuthModule } from '@hsoa/hsoa-library-auth';
import { ConfigModule } from '@hsoa/hsoa-library-config';

@Module({
  imports: [
    ConfigModule,
    AuthModule, // This will call configService.getCognito()
  ],
})
export class AppModule {}
```

**Required .env variables:**
```bash
COGNITO_USER_POOL_ID=us-east-1_xxxxx
COGNITO_APP_CLIENT_ID=xxxxxxxxxxxxx
COGNITO_REGION=us-east-1
```

### Service That Doesn't Need Cognito

```typescript
// app.module.ts
import { ConfigModule } from '@hsoa/hsoa-library-config';

@Module({
  imports: [
    ConfigModule, // No AuthModule = no getCognito() call
  ],
})
export class AppModule {}
```

**No Cognito variables needed in .env** ✅

### Manually Using Cognito in a Service

```typescript
import { ConfigService } from '@hsoa/hsoa-library-config';

@Injectable()
export class MyService {
  constructor(private configService: ConfigService) {
    // Only validates Cognito config when this line runs
    const cognito = this.configService.getCognito();
  }
}
```

## Implementation Details

### Files Changed

1. **global.schema.ts**
   - Removed `cognito` from `GlobalConfigSchema` (no longer required at startup)
   - Exported `CognitoSchema` and `CognitoConfig` for lazy loading

2. **config-loader.ts**
   - Removed Cognito loading from `loadGlobalConfig()`
   - Cognito is no longer validated at construction time

3. **config.service.ts**
   - Added `cognitoConfig?: CognitoConfig` cache field
   - Updated `getCognito()` to lazy-load and cache config on first call

### Caching

The lazy-loaded config is cached after the first call:

```typescript
getCognito(): CognitoConfig {
  if (this.cognitoConfig) {
    return this.cognitoConfig; // Cached - no validation overhead
  }

  // First call - load, validate, and cache
  this.cognitoConfig = /* load and validate */;
  return this.cognitoConfig;
}
```

This means:
- ✅ No performance penalty for repeated calls
- ✅ Validation only happens once
- ✅ No environment variable reading after first call

## Testing

### Verify Service Without Cognito

```bash
cd hsoa-microservice-messaging

# .env has no COGNITO_* variables
cat .env
# PORT=3102
# EMAIL_PROVIDER='Sendgrid'
# ...

# Service starts successfully!
npm run start:dev
# ✅ Nest application successfully started
```

### Verify Service With Cognito Requirement

```bash
cd hsoa-microservice-brokerage

# Remove COGNITO_* from .env
# Try to start service
npm run start:dev
# ❌ Error: Environment variable COGNITO_USER_POOL_ID is required

# Add COGNITO_* back to .env
# Try again
npm run start:dev
# ✅ Nest application successfully started
```

## Future Extensions

This pattern can be extended to other optional features:

### DocuSign Configuration (Already Implemented)
```typescript
getDocuSignConfig(serviceName: string): DocuSignConfig {
  // Only validates when called
}
```

### Database Configuration (Already Implemented)
```typescript
getDatabaseConfig(serviceName: string): DatabaseConfig {
  // Only validates when called
}
```

### Potential Future Features
- **Twilio SMS**: `getTwilioConfig()` - only for services that send SMS
- **SendGrid Email**: `getSendGridConfig()` - only for services that send email
- **AWS S3**: `getS3Config()` - only for services that use file storage
- **Redis**: `getRedisConfig()` - only for services that use caching

## Migration Guide

If you're updating an existing service:

### 1. No Code Changes Needed!
Services that already use `configService.getCognito()` will continue to work exactly as before.

### 2. Update .env.example (Optional)
Mark Cognito as optional if your service doesn't use it:

```bash
# Before
# Cognito Configuration (REQUIRED)

# After
# Cognito Configuration (Optional - Only if using JWT authentication)
# If your service doesn't use authentication, you can omit these variables.
```

### 3. Remove Unused Env Vars (Optional)
If your service doesn't use authentication, you can remove Cognito variables from your `.env` file:

```bash
# Delete these if not using authentication:
# COGNITO_USER_POOL_ID=...
# COGNITO_APP_CLIENT_ID=...
# COGNITO_REGION=...
```

## Troubleshooting

### Q: My service fails with "COGNITO_USER_POOL_ID is required" but I don't use auth!

**A:** Your service is probably importing `AuthModule` from `@hsoa/hsoa-library-auth`. Either:
1. Add Cognito env vars to your `.env` file, OR
2. Remove `AuthModule` from your imports if you don't actually need authentication

### Q: How do I know which env vars my service needs?

**A:** Look at your `app.module.ts` imports:
- `AuthModule` → Needs Cognito
- `TypeOrmModule` → Needs Database
- DocuSign services → Needs DocuSign

### Q: Can I make other config optional?

**A:** Yes! Follow the same pattern:
1. Remove from `GlobalConfigSchema`
2. Create a separate schema (e.g., `TwilioSchema`)
3. Add a lazy-loading method to `ConfigService` (e.g., `getTwilioConfig()`)
4. Cache the result in a private field

## Summary

✅ **Services only provide env vars they actually use**
✅ **Clear, fail-fast error messages when config is missing**
✅ **No performance penalty (caching after first load)**
✅ **Backward compatible with existing services**
✅ **Easy to extend pattern to other optional features**
