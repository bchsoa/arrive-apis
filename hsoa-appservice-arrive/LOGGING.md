# Logging Configuration

The `hsoa-appservice-arrive` service uses Winston logging via `@hsoa/hsoa-library-logging` with environment-specific log levels.

## Log Levels

The service supports standard Winston log levels (in order of verbosity):

- **`error`** - Only errors (least verbose)
- **`warn`** - Warnings and errors
- **`info`** - Info, warnings, and errors (default)
- **`debug`** - Debug, info, warnings, and errors
- **`verbose`** - All levels (most verbose)

## Environment Configuration

Log levels are configured via environment files:

| Environment | File | Log Level | Purpose |
|-------------|------|-----------|---------|
| Development | `.env.development` | `debug` | Verbose logging for troubleshooting |
| Production | `.env.production` | `warn` | Reduced logging for performance |
| Test | `.env.test` | `error` | Minimal logging for test clarity |

## Usage

### Running with specific environment

```bash
# Development (debug logs)
NODE_ENV=development npm run start:dev

# Production (warn logs only)
NODE_ENV=production npm run start:prod

# Test (error logs only)
NODE_ENV=test npm test
```

### Local overrides

Create `.env.{environment}.local` files (gitignored) for local overrides:

```bash
# .env.development.local
LOG_LEVEL=verbose  # Override to see all logs locally
```

### In code

The logger respects the configured level:

```typescript
// These messages will appear based on LOG_LEVEL setting
this.logger.error('Critical error',error instanceof Error ? error.stack : String(error),ArriveService.name);    // Always logged
this.logger.warn('Warning message',ArriveService.name);     // Logged if level >= warn
this.logger.info('Info message',ArriveService.name);        // Logged if level >= info
this.logger.debug('Debug details',ArriveService.name);      // Only in debug/verbose
```

## Configuration Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `LOG_LEVEL` | `info` | Winston log level |
| `APP_NAME` | `hsoa-appservice-arrive` | Service identifier in logs |
| `NODE_ENV` | `development` | Environment (development/production/test) |

## Correlation IDs

All HTTP requests automatically receive a correlation ID via `CorrelationIdMiddleware`. This ID is included in all log entries for request tracing.

## Sanitization

The logging library automatically sanitizes sensitive data (passwords, tokens, SSNs, etc.) from log messages.

## Production Logging

In production (`NODE_ENV=production`), logs are sent to Loki for centralized aggregation and querying. Console logging is disabled in production.
