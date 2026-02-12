import { IsString, IsUrl } from 'class-validator';
import { ConfigSchema, EnvVar } from './config-schema';

/**
 * Cognito configuration with validation
 */
export class CognitoConfig extends ConfigSchema {
  @IsString()
  @EnvVar('COGNITO_USER_POOL_ID')
  userPoolId: string;

  @IsString()
  @EnvVar('COGNITO_APP_CLIENT_ID')
  clientId: string;

  @IsString()
  @EnvVar('COGNITO_REGION')
  region: string;

  @IsUrl({
    require_tld: false,
  })
  @EnvVar(
    'COGNITO_AUTHORITY',
    (config: CognitoConfig) =>
      `https://cognito-idp.${config.region}.amazonaws.com/${config.userPoolId}`,
  )
  authority: string;
}
