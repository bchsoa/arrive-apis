import { IsInt, Max, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ConfigSchema, EnvVar } from './config-schema';
import { GlobalConfig } from './global.config';
import { DocuSignConfig } from './docusign.config';
import { IsBoolean } from '@hsoa/hsoa-library-commons';

export class ArriveServiceDetails extends ConfigSchema {
  @IsInt()
  @Min(1)
  @Max(65535)
  @EnvVar('PORT')
  port: number;

  @IsBoolean()
  @EnvVar('DISABLE_AUTH')
  disableAuth: boolean;
}

export class ArriveServiceConfig extends ConfigSchema {
  @ValidateNested()
  @Type(() => GlobalConfig)
  global: GlobalConfig;

  @ValidateNested()
  @Type(() => DocuSignConfig)
  docusign: DocuSignConfig;

  @ValidateNested()
  @Type(() => ArriveServiceDetails)
  service: ArriveServiceDetails;
}
