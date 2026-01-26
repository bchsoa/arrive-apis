import { z } from 'zod';

/**
 * Email provider types
 */
export enum EmailProvider {
  SENDGRID = 'sendgrid',
}

/**
 * Base email configuration schema
 */
export const EmailConfigSchema = z.object({
  provider: z.nativeEnum(EmailProvider),
});

/**
 * SendGrid configuration schema
 */
export const SendGridConfigSchema = EmailConfigSchema.extend({
  provider: z.literal(EmailProvider.SENDGRID),
  apiKey: z.string().min(1, 'SendGrid API Key is required'),
  senderEmail: z.string().email('SendGrid Sender Email must be a valid email'),
  senderFirstName: z.string().min(1, 'SendGrid Sender First Name is required'),
  senderLastName: z.string().min(1, 'SendGrid Sender Last Name is required'),
  arriveUnsubscribeGroupId: z
    .number()
    .int()
    .nonnegative('Arrive Unsubscribe Group ID must be a non-negative integer'),
  baaEmailTemplateId: z
    .string()
    .startsWith(
      'd-',
      'BAA Email Template ID must be a valid SendGrid template ID starting with d-',
    ),
  baaCompletedAgentEmailTemplateId: z
    .string()
    .startsWith(
      'd-',
      'BAA Completed Agent Email Template ID must be a valid SendGrid template ID starting with d-',
    ),
  baaCompletedBuyerEmailTemplateId: z
    .string()
    .startsWith(
      'd-',
      'BAA Completed Buyer Email Template ID must be a valid SendGrid template ID starting with d-',
    ),
});

/**
 * Type definitions
 */
export type EmailConfig = z.infer<typeof EmailConfigSchema>;
export type SendGridConfig = z.infer<typeof SendGridConfigSchema>;

/**
 * Union type for all provider configs
 */
export type EmailProviderConfig = SendGridConfig; // | MailChimpConfig
