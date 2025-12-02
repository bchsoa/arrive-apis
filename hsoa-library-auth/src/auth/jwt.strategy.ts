import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { passportJwtSecret } from 'jwks-rsa';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { UserClient } from '@hsoa/hsoa-api-auth';
import { GetUserResponse } from '@hsoa/hsoa-api-auth/dist';

interface CognitoJwtPayload {
  sub: string;
  email: string;
  'cognito:groups'?: string[];
  client_id?: string;
  aud?: string;
  [key: string]: unknown;
}

interface ValidationResponse {
  userId: string;
  email: string;
  roles: string[];
  user: GetUserResponse;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: ConfigService,
    private readonly userClient: UserClient,
  ) {
    const authority = configService.get<string>('cognito.authority');
    const jwksUri = `${authority}/.well-known/jwks.json`;
    
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      // We don't specify audience here because Cognito Access Tokens use 'client_id'
      // while ID Tokens use 'aud'. We handle this validation manually in validate().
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

  async validate(payload: CognitoJwtPayload): Promise<ValidationResponse> {
    const clientId = this.configService.get<string>('cognito.clientId');
    
    // Verify that the token is intended for this client
    // Access Tokens have 'client_id', ID Tokens have 'aud'
    if (payload.client_id !== clientId && payload.aud !== clientId) {
      throw new UnauthorizedException('Invalid client_id or audience');
    }

    // look up user based on the sub.
    const user = await this.userClient.findBySub(payload.sub);

    if (!user) {
      throw new UnauthorizedException(
        'Could not find authorized user with sub',
      );
    }

    return {
      userId: payload.sub,
      email: payload.email,
      roles: payload['cognito:groups'] || [],
      user: user,
    };
  }
}
