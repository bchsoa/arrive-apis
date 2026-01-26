import { z } from 'zod';

/**
 * SMS provider types
 */
export enum SMSProvider {
  TWILIO = 'twilio',
}

/**
 * Base sms configuration schema
 */
export const SMSConfigSchema = z.object({
  provider: z.nativeEnum(SMSProvider),
});

/**
 * Twilio configuration schema
 */
export const TwilioConfigSchema = SMSConfigSchema.extend({
  provider: z.literal(SMSProvider.TWILIO),
  accountSID: z.string().min(1, 'TWILIO_ACCOUNT_SID is required'),
  authToken: z.string().min(1, 'TWILIO_AUTH_TOKEN is required'),
  from: z.string().min(1, 'TWILIO_SMS_FROM is required'),
});

/**
 * Type definitions
 */
export type SMSConfig = z.infer<typeof SMSConfigSchema>;
export type TwilioConfig = z.infer<typeof TwilioConfigSchema>;

/**
 * Union type for all provider configs
 */
export type SMSProviderConfig = TwilioConfig; // | ClerkConfig | VonageConfig | PlivoConfig
