import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { passportJwtSecret } from 'jwks-rsa';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import { UserClient, User, GetUserResponse } from '@hsoa/hsoa-api-auth';
import { withMicroserviceErrorHandling } from '@hsoa/hsoa-library-commons';

/**
 * Cognito ID Token payload structure.
 * Note: We use ID Tokens (not Access Tokens) because they contain user identity
 * claims like email, which are required for JIT user provisioning.
 */
interface CognitoIdTokenPayload {
  sub: string;
  aud: string; // App client ID - used for audience validation
  email: string;
  'cognito:groups'?: string[];
  token_use?: 'id'; // ID tokens have token_use: 'id'
  [key: string]: unknown;
}

interface ValidationResponse {
  userId: string;
  email: string;
  roles: string[];
  user: User;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: ConfigService,
    private readonly userClient: UserClient,
    private readonly logger: LoggerService,
  ) {
    const cognito = configService.getCognitoConfig();
    const authority = cognito.authority;
    const jwksUri = `${authority}/.well-known/jwks.json`;

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      // Audience validation is handled manually in validate() to provide better error logging
      issuer: authority,
      algorithms: ['RS256'],
      secretOrKeyProvider: passportJwtSecret({
        cache: true,
        rateLimit: true,
        jwksRequestsPerMinute: 5,
        jwksUri: jwksUri,
      }),
    });
  }

  async validate(payload: CognitoIdTokenPayload): Promise<ValidationResponse> {
    const cognito = this.configService.getCognitoConfig();
    const expectedClientId = cognito.clientId;

    this.logger.debug(
      `ID Token validation: sub=${payload.sub}, email=${payload.email}, aud=${payload.aud}`,
      JwtStrategy.name,
    );

    // Verify the ID Token's audience matches our app client ID
    if (payload.aud !== expectedClientId) {
      this.logger.error(
        `Invalid audience: expected=${expectedClientId}, got aud=${payload.aud}`,
        undefined,
        JwtStrategy.name,
      );
      throw new UnauthorizedException('Invalid token audience');
    }

    // JIT user provisioning: find existing user or create minimal record
    // This enables net-new users (agents or buyers) to authenticate without pre-population
    try {
      this.logger.info(
        `Calling findOrProvisionBySub: sub=${payload.sub}, email=${payload.email}`,
        JwtStrategy.name,
      );

      const userResponse = await withMicroserviceErrorHandling<GetUserResponse>(
        () =>
          this.userClient.findOrProvisionBySub(
            payload.sub,
            payload.email,
            'cognito',
          ),
        `Failed to find or provision with sub ${payload.sub} and email ${payload.email}`,
        this.logger,
        JwtStrategy.name,
      );

      this.logger.info(
        `findOrProvisionBySub succeeded: userId=${userResponse.user?.id}`,
        JwtStrategy.name,
      );

      return {
        userId: payload.sub,
        email: payload.email,
        roles: payload['cognito:groups'] || [],
        user: userResponse.user,
      };
    } catch (error) {
      this.logger.error(
        `findOrProvisionBySub failed: sub=${payload.sub}, email=${payload.email}`,
        error instanceof Error ? error.stack : String(error),
        JwtStrategy.name,
      );
      throw new UnauthorizedException('User provisioning failed');
    }
  }
}
