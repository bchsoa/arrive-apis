import { IsUrl, IsEnum } from 'class-validator';
import { AppsConfig } from './apps.config';
import { ConfigSchema, EnvVar, NestedConfig } from './config-schema';
import { ServicesConfig } from './services.config';

export enum Environment {
  DEVELOPMENT = 'development',
  STAGING = 'staging',
  PRODUCTION = 'production',
}

export class GlobalConfig extends ConfigSchema {
  @NestedConfig(ServicesConfig)
  services: ServicesConfig;

  @NestedConfig(AppsConfig)
  appServices: AppsConfig;

  @IsEnum(Environment)
  @EnvVar('NODE_ENV', Environment.DEVELOPMENT)
  environment: Environment;
}

/**
 * Apps URL configuration (for frontend apps)
 */
export class AppsUrlConfig extends ConfigSchema {
  @IsUrl({
    require_tld: false,
  })
  @EnvVar('AGENT_APP_URL')
  agent: string;

  @IsUrl({
    require_tld: false,
  })
  @EnvVar('BUYER_APP_URL')
  buyer: string;
}
