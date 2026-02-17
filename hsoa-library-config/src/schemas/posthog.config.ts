import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  Min,
} from 'class-validator';
import { ConfigSchema, EnvVar } from './config-schema';
import { IsBoolean } from '@hsoa/hsoa-library-commons';

export class CorePostHogConfig extends ConfigSchema {
  @IsString()
  @IsOptional()
  @EnvVar('POSTHOG_API_KEY')
  apiKey?: string;
}

/**
 * PostHog configuration with validation
 */
export class EnabledPostHogConfig extends CorePostHogConfig {
  @IsString()
  @IsNotEmpty()
  @EnvVar('POSTHOG_API_KEY')
  declare apiKey: string; // api key is required if post hog is enabled

  @IsBoolean()
  @EnvVar('POSTHOG_ENABLED', true)
  enabled: boolean;

  @IsUrl({
    require_tld: false,
  })
  @EnvVar('POSTHOG_HOST', 'https://us.i.posthog.com')
  host: string;

  @IsNumber()
  @Min(1)
  @EnvVar('POSTHOG_FLUSH_AT', 1)
  flushAt: number;

  @IsNumber()
  @Min(0)
  @EnvVar('POSTHOG_FLUSH_INTERVAL', 0)
  flushInterval: number;
}
