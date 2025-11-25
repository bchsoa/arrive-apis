import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { passportJwtSecret } from 'jwks-rsa';
import { ConfigService } from '@hsoa/hsoa-library-config';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly configService: ConfigService) {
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

  async validate(payload: any) {
    const clientId = this.configService.get<string>('cognito.clientId');

    // Verify that the token is intended for this client
    // Access Tokens have 'client_id', ID Tokens have 'aud'
    if (payload.client_id !== clientId && payload.aud !== clientId) {
      throw new UnauthorizedException('Invalid client_id or audience');
    }

    return {
      userId: payload.sub,
      email: payload.email,
      roles: payload['cognito:groups'] || [],
    };
  }
}
