# Manual Testing Checklist - Configuration Migration

This checklist should be used to manually test each migrated service to ensure the new configuration system works correctly.

## Prerequisites

Before testing any service:
- [ ] Ensure database is running (for microservices/appservices with DB)
- [ ] Have valid Cognito credentials in environment
- [ ] Have DocuSign credentials (for hsoa-appservice-arrive)

---

## General Service Tests

For each service, perform the following tests:

### 1. Environment Variable Loading

**Test: Service starts with valid .env file**
- [ ] Create/update `.env` file in service directory with all required variables
- [ ] Run `pnpm --filter <service-name> run start:dev`
- [ ] Verify service starts successfully
- [ ] Check logs show which .env file was loaded
- [ ] Expected: Service starts, logs show environment loaded

**Test: Service uses environment variables over defaults**
- [ ] Set custom port in `.env` (e.g., `PORT=9999`)
- [ ] Start service
- [ ] Verify service listens on custom port
- [ ] Expected: Service uses custom port, not default

### 2. Fail-Fast Validation

**Test: Service fails when required env var is missing**
- [ ] Remove a required environment variable (e.g., delete `COGNITO_USER_POOL_ID`)
- [ ] Attempt to start service
- [ ] Expected: Service fails immediately on startup with clear error message:
  ```
  ❌ Configuration validation failed for <service>:
    - cognito.userPoolId: Cognito User Pool ID is required

  Please check your .env file and environment variables.
  ```

**Test: Service fails when env var has wrong type**
- [ ] Set invalid port value (e.g., `PORT=invalid`)
- [ ] Attempt to start service
- [ ] Expected: Service fails with error:
  ```
  Environment variable PORT must be a valid integer, got: invalid
  ```

### 3. Configuration Access

**Test: ConfigService is injectable**
- [ ] Service has access to ConfigService
- [ ] Can call `getServicePort()`, `getCognito()`, etc.
- [ ] Expected: All config methods work, return correct values

**Test: Type safety works**
- [ ] TypeScript knows all config properties
- [ ] Auto-complete works in IDE
- [ ] Expected: No TypeScript errors, full IntelliSense support

---

## Service-Specific Tests

### hsoa-library-auth

**JWT Strategy Tests:**
- [ ] Service starts successfully
- [ ] JWT strategy initializes with Cognito config
- [ ] Check logs show correct authority URL from config
- [ ] Verify clientId is loaded from environment (not hardcoded)
- [ ] Test authentication with valid JWT token
- [ ] Expected: Auth works, no hardcoded Cognito values

**Environment Variables Required:**
```bash
COGNITO_USER_POOL_ID=<your-pool-id>
COGNITO_APP_CLIENT_ID=<your-client-id>
COGNITO_REGION=us-east-1
```

---

### hsoa-microservice-brokerage

**Database Connection Tests:**
- [ ] Service starts with valid database config
- [ ] TypeORM connects to database using ConfigService
- [ ] Check logs show correct database host/port
- [ ] Verify schema is set correctly
- [ ] Run migration: `pnpm --filter hsoa-microservice-brokerage run migration:run`
- [ ] Expected: Database connects, migrations run successfully

**Configuration Tests:**
- [ ] Test with `DATABASE_SSL=true`
- [ ] Test with `DATABASE_SYNCHRONIZE=false`
- [ ] Test with `DATABASE_LOGGING=true`
- [ ] Verify each boolean is parsed correctly
- [ ] Expected: All boolean values work as expected

**HTTP Client Tests:**
- [ ] Verify service can resolve other service URLs via ConfigService
- [ ] Expected: Service URLs are accessible

**Environment Variables Required:**
```bash
COGNITO_USER_POOL_ID=<your-pool-id>
COGNITO_APP_CLIENT_ID=<your-client-id>
COGNITO_REGION=us-east-1
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=hsoa_db
DATABASE_SCHEMA=brokerage
DATABASE_USER=admin
DATABASE_PASSWORD=admin
DATABASE_SSL=false
DATABASE_SYNCHRONIZE=false
DATABASE_LOGGING=false
```

---

### hsoa-microservice-consumer

Same tests as hsoa-microservice-brokerage, but with:
- [ ] `DATABASE_SCHEMA=consumer`
- [ ] Service listens on correct port (3101)

---

### hsoa-microservice-messaging

**Service Tests:**
- [ ] Service starts successfully (no database needed)
- [ ] Service listens on correct port (3102)
- [ ] ConfigService provides service URLs
- [ ] Expected: Service starts, port is correct

**Environment Variables Required:**
```bash
COGNITO_USER_POOL_ID=<your-pool-id>
COGNITO_APP_CLIENT_ID=<your-client-id>
COGNITO_REGION=us-east-1
```

---

### hsoa-microservice-documents

Same tests as hsoa-microservice-brokerage, but with:
- [ ] `DATABASE_SCHEMA=documents`
- [ ] Service listens on correct port (3103)
- [ ] Swagger UI accessible at `/api/docs`

---

### hsoa-appservice-auth

**Database + Cognito Tests:**
- [ ] Service starts with valid database config
- [ ] Service starts with valid Cognito config
- [ ] Database connects correctly
- [ ] Cognito config is accessible
- [ ] Service listens on correct port (3001)
- [ ] Expected: Both database and Cognito work

**Environment Variables Required:**
```bash
COGNITO_USER_POOL_ID=<your-pool-id>
COGNITO_APP_CLIENT_ID=<your-client-id>
COGNITO_REGION=us-east-1
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=hsoa_db
DATABASE_SCHEMA=auth
DATABASE_USER=admin
DATABASE_PASSWORD=admin
DATABASE_SSL=false
DATABASE_SYNCHRONIZE=false
DATABASE_LOGGING=false
```

---

### hsoa-appservice-arrive

**DocuSign Integration Tests:**
- [ ] Service starts with valid DocuSign config
- [ ] DocuSignService loads config via ConfigService
- [ ] No hardcoded DocuSign values remain
- [ ] Test DocuSign authentication (if credentials available)
- [ ] Service listens on correct port (3000)
- [ ] Swagger UI accessible at `/api-docs`
- [ ] Expected: DocuSign config loads correctly

**Configuration Tests:**
- [ ] Verify `integrationKey` is loaded from env
- [ ] Verify `userId` is loaded from env
- [ ] Verify `authServer` URL is valid
- [ ] Verify `apiHost` URL is valid
- [ ] Verify `scopes` array is parsed correctly from comma-separated string
- [ ] Verify `privateKeyBase64` is loaded
- [ ] Verify `baaTemplateId` is loaded
- [ ] Expected: All DocuSign config fields are present and valid

**Environment Variables Required:**
```bash
COGNITO_USER_POOL_ID=<your-pool-id>
COGNITO_APP_CLIENT_ID=<your-client-id>
COGNITO_REGION=us-east-1
DOCUSIGN_INTEGRATION_KEY=<your-integration-key>
DOCUSIGN_USER_ID=<your-user-id>
DOCUSIGN_AUTH_SERVER=https://account-d.docusign.com
DOCUSIGN_API_HOST=https://demo.docusign.net
DOCUSIGN_API_VERSION=v2/
DOCUSIGN_SCOPES=signature,impersonation
DOCUSIGN_REDIRECT_URI=http://localhost:3000
DOCUSIGN_PRIVATE_KEY_BASE64=<base64-encoded-private-key>
DOCUSIGN_BAA_TEMPLATE_ID=<your-template-id>
```

---

## Cross-Service Tests

### Service-to-Service Communication

**Test: HTTP clients resolve service URLs**
- [ ] Start multiple services
- [ ] Verify one service can call another via HTTP client
- [ ] Check logs show correct target URL
- [ ] Expected: Services can communicate

**Test: Custom service URLs work**
- [ ] Set custom service URL in environment (e.g., `BROKERAGE_SERVICE_URL=http://custom-host:3100`)
- [ ] Start services
- [ ] Verify client uses custom URL
- [ ] Expected: Custom URLs are respected

---

## Regression Tests

### Verify Existing Functionality

For each migrated service:
- [ ] Run all unit tests: `pnpm --filter <service-name> run test`
- [ ] Run all integration tests (if available)
- [ ] Run linting: `pnpm --filter <service-name> run lint`
- [ ] Build service: `pnpm --filter <service-name> run build`
- [ ] Expected: All tests pass, no lint errors, builds successfully

### Verify Database Migrations Still Work

For services with databases:
- [ ] Generate a test migration: `pnpm --filter <service-name> run typeorm -- migration:generate ./src/db/migrations/test -d ./src/db/data-source.ts`
- [ ] Run migration: `pnpm --filter <service-name> run migration:run`
- [ ] Expected: TypeORM CLI still works with new ConfigService

---

## Performance Tests

### Startup Time

- [ ] Measure startup time with old config (baseline)
- [ ] Measure startup time with new config
- [ ] Expected: Startup time similar or faster (validation is minimal overhead)

### Memory Usage

- [ ] Check memory usage with old config (baseline)
- [ ] Check memory usage with new config
- [ ] Expected: Memory usage similar (ConfigService is lightweight)

---

## Documentation Tests

### Check Inline Documentation

- [ ] Verify ConfigService methods have JSDoc comments
- [ ] Verify schemas have descriptive error messages
- [ ] Expected: Code is well-documented

### Check Error Messages

- [ ] Intentionally cause various validation errors
- [ ] Verify error messages are clear and helpful
- [ ] Verify error messages include field name and expected type
- [ ] Expected: Error messages guide developer to fix issue

---

## Security Tests

### Sensitive Data

- [ ] Verify no secrets are logged (database password, private keys, etc.)
- [ ] Verify `.env` files are in `.gitignore`
- [ ] Expected: No secrets exposed in logs or source control

### Environment Variables

- [ ] Verify all sensitive config comes from environment (not hardcoded)
- [ ] Verify validation doesn't expose sensitive values in error messages
- [ ] Expected: Sensitive data is protected

---

## Sign-Off Checklist

Before considering migration complete:

- [ ] All services build successfully
- [ ] All existing tests pass
- [ ] All new integration tests pass
- [ ] All manual tests pass
- [ ] No hardcoded configuration values remain
- [ ] All old `src/config/` directories deleted
- [ ] Documentation updated (if applicable)
- [ ] Team trained on new configuration system
- [ ] `.env.example` files created (if needed)

---

## Common Issues and Solutions

### Issue: "Environment variable X is required"

**Solution:** Add the missing variable to your `.env` file or environment.

### Issue: "must be a valid integer"

**Solution:** Ensure port/number values are numeric, not strings with quotes or letters.

### Issue: "Invalid URL"

**Solution:** Ensure URL values include protocol (http:// or https://).

### Issue: Service can't connect to database

**Solution:** Verify DATABASE_SCHEMA is set correctly and database exists.

### Issue: TypeORM migrations fail

**Solution:** Ensure `data-source.ts` uses ConfigService correctly and all required env vars are set.

---

## Testing Timeline

Suggested timeline for manual testing:

1. **Day 1:** Test hsoa-library-config unit tests
2. **Day 2:** Test hsoa-library-auth and hsoa-microservice-brokerage
3. **Day 3:** Test remaining microservices (consumer, messaging, documents)
4. **Day 4:** Test appservices (auth, arrive)
5. **Day 5:** Cross-service and regression testing
6. **Day 6:** Performance and security testing
7. **Day 7:** Final sign-off and documentation

---

## Notes

- Always test in a development environment first
- Keep a backup of old configuration before testing
- Document any issues found during testing
- Update this checklist if new test cases are discovered
