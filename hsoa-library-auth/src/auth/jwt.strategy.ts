import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { passportJwtSecret } from 'jwks-rsa';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { UserClient, User } from '@hsoa/hsoa-api-auth';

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
  user: User;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: ConfigService,
    private readonly userClient: UserClient,
  ) {
    //configService.get<string>('cognito.authority');
    const authority =
      'https://cognito-idp.us-east-1.amazonaws.com/us-east-1_My3Bhs1Oa';
    const jwksUri = `${authority}/.well-known/jwks.json`;

    console.log('AUTHORITY', authority);
    console.log('JWKC_URI', jwksUri);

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
    // const clientId = this.configService.get<string>('cognito.clientId');
    // const clientId = '5kqcsouepncgsp05gihsdscosi';
    const clientId = '32f8johe38i2lanp3jqspuvgko';
    console.log('COGNITO_CLIENT_ID', clientId);
    console.log('PAYLOAD.aud', payload.aud);
    console.log('PAYLOAD.sub', payload.sub);
    console.log('PAYLOAD.client_id', payload.client_id);

    // Verify that the token is intended for this client
    // Access Tokens have 'client_id', ID Tokens have 'aud'
    if (payload.client_id !== clientId && payload.aud !== clientId) {
      throw new UnauthorizedException('Invalid client_id or audience');
    }

    try {
      // look up user based on the sub.
      const userResponse = await this.userClient.findBySub(payload.sub);
      return {
        userId: payload.sub,
        email: payload.email,
        roles: payload['cognito:groups'] || [],
        user: userResponse.user,
      };
    } catch {
      throw new UnauthorizedException(
        'Could not find authorized user with sub',
      );
    }
  }
}
