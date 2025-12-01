# Cognito Configuration for Arrive Platform

This document describes the Amazon Cognito configuration for the Arrive platform.

## Overview

The Arrive platform uses Amazon Cognito for user authentication. There are two user pools planned:

1. **arrive-agent-local** - For real estate agents (currently active)
2. **arrive-buyer** (future) - For home buyers

## Current State: arrive-agent-local User Pool

### User Pool Details

- **Name:** arrive-agent-local
- **Region:** us-east-1
- **Purpose:** Authentication for real estate agents

### Identity Providers

| Provider | Type | Details |
|----------|------|---------|
| entra | OIDC (Microsoft Entra ID) | Allows agents to sign in with their Microsoft work accounts |
| Cognito user pool | Built-in | Standard username/password authentication |

### App Clients

#### 1. arrive-agent-flutter (Recommended for Flutter App)

This is the primary app client for the Flutter mobile/web application.

| Setting | Value |
|---------|-------|
| Client ID | `5kqcsouepncgsp05gihsdscosi` |
| Identity Providers | entra only |
| OAuth Flows | Authorization code grant |
| Callback URLs | Needs update (see below) |
| Sign-out URLs | Needs update (see below) |

**Recommended Callback URLs:**
```
https://agent.sandbox.arrivehome.net/callback
https://agent.dev.arrivehome.net/callback
myapp://callback  (for mobile deep linking)
```

**Recommended Sign-out URLs:**
```
https://agent.sandbox.arrivehome.net
https://agent.dev.arrivehome.net
myapp://signout
```

#### 2. arrive-apis-local (Backend Testing/M2M)

This client appears to have been created for backend testing or machine-to-machine communication.

| Setting | Value |
|---------|-------|
| Client ID | `32f8johe38i2lanp3jqspuvgko` |
| Identity Providers | Cognito user pool, entra |
| Callback URLs | `https://accounts.arrivehome.net`, `https://auth.arrivehome.net` |

**Status:** Unclear purpose. Consider deprecating if not needed.

## Hosted UI Domain

The user pool has a custom domain configured:

- **Domain:** auth.arrivehome.net
- **Certificate:** Required ACM certificate in us-east-1

### DNS Requirements

Add CNAME record in Azure DNS (arrivehome.net zone):
```
auth CNAME <cognito-domain-target>
```

The Cognito domain target can be found in the AWS Console under:
Cognito → User Pools → arrive-agent-local → App Integration → Domain

## Integration with arrive-apis Backend

### Which Services Need Cognito?

| Service | Needs Cognito? | Purpose |
|---------|---------------|---------|
| hsoa-appservice-arrive | Yes | Validate JWT tokens from Flutter app |
| hsoa-appservice-auth | Yes | User management, token validation |
| hsoa-microservice-* | No | Internal services, trust appservice layer |

### Backend Configuration

The backend services should be configured with:

```yaml
# Environment variables for Cognito integration
COGNITO_USER_POOL_ID: <user-pool-id>
COGNITO_CLIENT_ID: <app-client-id>
COGNITO_REGION: us-east-1
```

### JWT Validation

Backend services validate JWT tokens using the JWKS endpoint:
```
https://cognito-idp.us-east-1.amazonaws.com/<user-pool-id>/.well-known/jwks.json
```

## Recommended Actions

### 1. Clean Up App Clients

- [ ] Confirm `arrive-agent-flutter` is the correct client for Flutter app
- [ ] Update callback URLs to use actual domains
- [ ] Deprecate or document `arrive-apis-local` if not needed

### 2. Configure Hosted UI Domain

- [ ] Verify ACM certificate for auth.arrivehome.net exists in us-east-1
- [ ] Add CNAME record in Azure DNS
- [ ] Test hosted UI: https://auth.arrivehome.net

### 3. Terraform Management (Future)

Consider managing Cognito via Terraform for consistency:

```hcl
# terraform/aws/environments/sandbox/global/cognito/main.tf
resource "aws_cognito_user_pool" "arrive_agent" {
  name = "arrive-agent-sandbox"
  # ... configuration
}

resource "aws_cognito_user_pool_client" "flutter_app" {
  name         = "arrive-agent-flutter"
  user_pool_id = aws_cognito_user_pool.arrive_agent.id
  # ... configuration
}
```

## Microsoft Entra ID (Azure AD) Integration

The `entra` identity provider is configured for Microsoft authentication:

| Setting | Value |
|---------|-------|
| Client ID | `18eb0022-f97f-4236-a3b8-b24e09304dcb` |
| Issuer | `https://login.microsoftonline.com/2ee229a9-3b45-4980-b85f-6ac86d92f069/v2.0` |
| Auth Endpoint | `https://login.microsoftonline.com/.../oauth2/v2.0/authorize` |
| Token Endpoint | `https://login.microsoftonline.com/.../oauth2/v2.0/token` |

**Note:** The Azure AD app registration needs to be configured correctly on the Azure side. Work with your Azure admin to ensure:
- Redirect URIs match Cognito's requirements
- Token configuration is correct
- Required API permissions are granted

## References

- [AWS Cognito Documentation](https://docs.aws.amazon.com/cognito/)
- [Cognito with NestJS](https://docs.aws.amazon.com/cognito/latest/developerguide/amazon-cognito-user-pools-authentication-flow.html)
- [OIDC Identity Providers](https://docs.aws.amazon.com/cognito/latest/developerguide/cognito-user-pools-oidc-idp.html)


