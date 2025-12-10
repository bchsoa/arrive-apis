import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { passportJwtSecret } from 'jwks-rsa';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { UserClient, User } from '@hsoa/hsoa-api-auth';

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
  private readonly logger = new Logger(JwtStrategy.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly userClient: UserClient,
  ) {
    const cognito = configService.getCognito();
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
    const cognito = this.configService.getCognito();
    const expectedClientId = cognito.clientId;

    this.logger.debug(
      `ID Token validation: sub=${payload.sub}, email=${payload.email}, aud=${payload.aud}`,
    );

    // Verify the ID Token's audience matches our app client ID
    if (payload.aud !== expectedClientId) {
      this.logger.error(
        `Invalid audience: expected=${expectedClientId}, got aud=${payload.aud}`,
      );
      throw new UnauthorizedException('Invalid token audience');
    }

    // JIT user provisioning: find existing user or create minimal record
    // This enables net-new users (agents or buyers) to authenticate without pre-population
    try {
      this.logger.log(
        `Calling findOrProvisionBySub: sub=${payload.sub}, email=${payload.email}`,
      );
      const userResponse = await this.userClient.findOrProvisionBySub(
        payload.sub,
        payload.email,
        'cognito',
      );
      this.logger.log(
        `findOrProvisionBySub succeeded: userId=${userResponse.user?.id}`,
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
      );
      throw new UnauthorizedException('User provisioning failed');
    }
  }
}
