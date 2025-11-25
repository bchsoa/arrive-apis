# Disabling Authentication for Development

## Overview

The `hsoa-appservice-arrive` application supports disabling JWT authentication via an environment variable. This is useful for local development and testing scenarios where you want to bypass authentication requirements.

## How to Use

### Enable/Disable Authentication

Edit the `.env` file and set the `DISABLE_AUTH` variable:

```bash
# Disable authentication (allows all requests without JWT token)
DISABLE_AUTH=true

# Enable authentication (requires valid JWT token)
DISABLE_AUTH=false
```

### Default Behavior

- **Default**: Authentication is **enabled** (DISABLE_AUTH=false)
- If the variable is not set or set to any value other than `"true"`, authentication will be enforced

## Implementation Details

### OptionalJwtAuthGuard

A custom guard (`OptionalJwtAuthGuard`) wraps the standard `JwtAuthGuard` and checks the `DISABLE_AUTH` environment variable at runtime:

```typescript
// Location: src/guards/optional-jwt-auth.guard.ts

@Injectable()
export class OptionalJwtAuthGuard extends JwtAuthGuard {
  constructor(private configService: ConfigService) {
    super();
  }

  canActivate(context: ExecutionContext) {
    const authDisabled = this.configService.get<string>('DISABLE_AUTH') === 'true';

    if (authDisabled) {
      // Auth is disabled, allow all requests
      return true;
    }

    // Auth is enabled, use normal JWT validation
    return super.canActivate(context);
  }
}
```

### Controller Usage

The `AgreementController` uses `@UseGuards(OptionalJwtAuthGuard)` instead of the standard `JwtAuthGuard`:

```typescript
@Controller('agreements')
@ApiTags('agreements')
export class AgreementController {
  @Post()
  @UseGuards(OptionalJwtAuthGuard)  // ← Uses optional guard
  @ApiBearerAuth()
  async create(@Body() request: CreateAgreementRequest) {
    // ...
  }
}
```

## Security Considerations

⚠️ **WARNING**: Only disable authentication in development/testing environments!

- **DO NOT** set `DISABLE_AUTH=true` in production
- Always use proper authentication in staging and production environments
- Add this variable to your `.gitignore` or use environment-specific configuration management

## Testing with Authentication Disabled

When `DISABLE_AUTH=true`, you can make API requests without providing a JWT token:

```bash
# No Authorization header needed
curl -X POST http://localhost:3000/agreements \
  -H "Content-Type: application/json" \
  -d '{"buyer": {...}, "startDate": "2025-01-01", ...}'
```

When `DISABLE_AUTH=false`, you must provide a valid JWT token:

```bash
# Authorization header required
curl -X POST http://localhost:3000/agreements \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{"buyer": {...}, "startDate": "2025-01-01", ...}'
```

## Swagger UI

The Swagger UI (`@ApiBearerAuth()`) decorator remains in place regardless of the `DISABLE_AUTH` setting. This ensures the API documentation always shows the authentication requirement, even when it's temporarily disabled for development.
