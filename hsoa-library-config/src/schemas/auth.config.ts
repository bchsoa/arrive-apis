import { IsInt, Max, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ConfigSchema, EnvVar } from './config-schema';
import { GlobalConfig } from './global.config';
import { DatabaseConfig } from './database.config';
import { IsBoolean } from '@hsoa/hsoa-library-commons';

export class AuthServiceDetails extends ConfigSchema {
  @IsInt()
  @Min(1)
  @Max(65535)
  @EnvVar('PORT')
  port: number;

  @IsBoolean()
  @EnvVar('DISABLE_AUTH')
  disableAuth: boolean;
}

export class AuthServiceConfig extends ConfigSchema {
  @ValidateNested()
  @Type(() => GlobalConfig)
  global: GlobalConfig;

  @ValidateNested()
  @Type(() => DatabaseConfig)
  database: DatabaseConfig;

  @ValidateNested()
  @Type(() => AuthServiceDetails)
  service: AuthServiceDetails;
}
