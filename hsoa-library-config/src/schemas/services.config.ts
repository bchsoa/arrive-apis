import { DataProperties } from '@hsoa/hsoa-library-commons';
import { IsInt, IsUrl, Max, Min } from 'class-validator';
import { EnvVar, ConfigSchema, NestedConfig } from './config-schema';

export class ServiceConfig extends ConfigSchema {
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
 * Individual service configs
 */
export class ArriveServiceConfig extends ServiceConfig {
  @EnvVar('ARRIVE_SERVICE_URL', 'http://localhost:3000')
  declare url: string;

  @EnvVar('ARRIVE_SERVICE_PORT', 3000)
  declare port: number;
}

export class AuthServiceConfig extends ServiceConfig {
  @EnvVar('AUTH_SERVICE_URL', 'http://localhost:3001')
  declare url: string;

  @EnvVar('AUTH_SERVICE_PORT', 3001)
  declare port: number;
}

export class BrokerageServiceConfig extends ServiceConfig {
  @EnvVar('BROKERAGE_SERVICE_URL', 'http://localhost:3100')
  declare url: string;

  @EnvVar('BROKERAGE_SERVICE_PORT', 3100)
  declare port: number;
}

export class ConsumerServiceConfig extends ServiceConfig {
  @EnvVar('CONSUMER_SERVICE_URL', 'http://localhost:3101')
  declare url: string;

  @EnvVar('CONSUMER_SERVICE_PORT', 3101)
  declare port: number;
}

export class MessagingServiceConfig extends ServiceConfig {
  @EnvVar('MESSAGING_SERVICE_URL', 'http://localhost:3102')
  declare url: string;

  @EnvVar('MESSAGING_SERVICE_PORT', 3102)
  declare port: number;
}

export class DocumentsServiceConfig extends ServiceConfig {
  @EnvVar('DOCUMENTS_SERVICE_URL', 'http://localhost:3103')
  declare url: string;

  @EnvVar('DOCUMENTS_SERVICE_PORT', 3103)
  declare port: number;
}

export class ServicesConfig extends ConfigSchema {
  @NestedConfig(ArriveServiceConfig)
  arrive: ArriveServiceConfig;
  @NestedConfig(AuthServiceConfig)
  auth: AuthServiceConfig;
  @NestedConfig(BrokerageServiceConfig)
  brokerage: BrokerageServiceConfig;
  @NestedConfig(ConsumerServiceConfig)
  consumer: ConsumerServiceConfig;
  @NestedConfig(MessagingServiceConfig)
  messaging: MessagingServiceConfig;
  @NestedConfig(DocumentsServiceConfig)
  documents: DocumentsServiceConfig;
}

export type ServiceConfigKey = keyof DataProperties<ServicesConfig>;
