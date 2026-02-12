import { IsArray, IsInt, IsString, IsUrl, Min } from 'class-validator';
import { ConfigSchema, EnvVar } from './config-schema';
import { Transform } from 'class-transformer';

export class DocuSignConfig extends ConfigSchema {
  @IsString()
  @EnvVar('DOCUSIGN_INTEGRATION_KEY')
  integrationKey: string;

  @IsString()
  @EnvVar('DOCUSIGN_USER_ID')
  userId: string;

  @IsUrl()
  @EnvVar('DOCUSIGN_AUTH_SERVER')
  authServer: string;

  @IsUrl()
  @EnvVar('DOCUSIGN_API_HOST')
  apiHost: string;

  @IsString()
  @EnvVar('DOCUSIGN_API_VERSION', 'v2/')
  apiVersion: string;

  @IsArray()
  @Transform(({ value }): string[] => {
    // class transformer doesn't know how to implicitly convert string version of this to an array so we need to do so manually
    if (typeof value == 'string') {
      if (value.includes('[') && value.includes(']')) {
        return JSON.parse(value);
      }
      return value.split(',');
    }
    return value;
  })
  @EnvVar('DOCUSIGN_SCOPES', ['signature', 'impersonation'])
  scopes: string[];

  @IsUrl({
    require_tld: false,
  })
  @EnvVar('DOCUSIGN_REDIRECT_URI', 'http://localhost:3000')
  redirectUri: string;

  @IsString()
  @EnvVar('DOCUSIGN_PRIVATE_KEY_BASE64')
  privateKeyBase64: string;

  @IsString()
  @EnvVar('DOCUSIGN_BAA_TEMPLATE_ID')
  baaTemplateId: string;

  @IsUrl({
    require_tld: false,
  })
  @EnvVar(
    'PHM_LAMBDA_URL',
    'https://42iscjdbxb.execute-api.us-east-1.amazonaws.com/dev/',
  )
  phmLambdaUrl: string;

  @IsString()
  @EnvVar('PHM_LAMBDA_API_KEY', '1ecD8hMyEYOc1ThHTCHn1NIJYShvQtc68ZTWBsi1')
  phmLambdaApiKey: string;

  @IsInt()
  @Min(1)
  @EnvVar('DOCUSIGN_NUM_COBUYERS_ALLOWED', 1)
  numCoBuyersAllowed: number;
}
