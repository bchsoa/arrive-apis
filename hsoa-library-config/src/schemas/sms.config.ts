import { IsEnum, IsString } from 'class-validator';
import { ConfigSchema, EnvVar } from './config-schema';
import { IsValue } from '@hsoa/hsoa-library-commons';

/**
 * SMS provider types
 */
export enum SMSProvider {
  TWILIO = 'twilio',
}

/**
 * Base SMS configuration
 */
export class SMSConfig extends ConfigSchema {
  @IsEnum(SMSProvider)
  @EnvVar('SMS_PROVIDER', SMSProvider.TWILIO)
  provider: SMSProvider;
}

/**
 * Twilio configuration
 */
export class TwilioConfig extends SMSConfig {
  @IsValue(SMSProvider.TWILIO)
  @EnvVar('SMS_PROVIDER')
  provider: SMSProvider = SMSProvider.TWILIO;

  @IsString()
  @EnvVar('TWILIO_ACCOUNT_SID')
  accountSID: string;

  @IsString()
  @EnvVar('TWILIO_AUTH_TOKEN')
  authToken: string;

  @IsString()
  @EnvVar('TWILIO_SMS_FROM')
  from: string;
}
