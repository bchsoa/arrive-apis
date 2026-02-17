import { DataProperties } from '@hsoa/hsoa-library-commons';
import { IsUrl, IsInt, Min, Max } from 'class-validator';
import { ConfigSchema, EnvVar, NestedConfig } from './config-schema';

export class AppConfig extends ConfigSchema {
  @IsUrl({
    require_tld: false, // if this is true it will fail validation on localhost
  })
  url: string;

  @IsInt()
  @Min(1)
  @Max(65535)
  port: number;
}

/**
 * Individual app configs
 */
export class AgentAppConfig extends AppConfig {
  @EnvVar('AGENT_APP_URL', 'http://localhost:5173')
  declare url: string;

  @EnvVar('AGENT_APP_PORT', 5173)
  declare port: number;
}
export class BuyerAppConfig extends AppConfig {
  @EnvVar('BUYER_APP_URL', 'http://localhost:5174')
  declare url: string;

  @EnvVar('BUYER_APP_PORT', 5174)
  declare port: number;
}

export class AppsConfig extends ConfigSchema {
  @NestedConfig(AgentAppConfig)
  agent: AgentAppConfig;
  @NestedConfig(BuyerAppConfig)
  buyer: BuyerAppConfig;
}

export type AppsConfigKey = keyof DataProperties<AppsConfig>;
