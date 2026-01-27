import { z } from 'zod';

/**
 * Email provider types
 */
export enum EmailProvider {
  SENDGRID = 'sendgrid',
  SMTP = 'smtp',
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
 * SMTP configuration schema (for Mailhog and other SMTP servers)
 */
export const SmtpConfigSchema = EmailConfigSchema.extend({
  provider: z.literal(EmailProvider.SMTP),
  host: z.string().min(1, 'SMTP Host is required'),
  port: z.number().int().positive('SMTP Port must be a positive integer'),
  secure: z.boolean().optional(),
  senderEmail: z.string().email('SMTP Sender Email must be a valid email'),
  senderFirstName: z.string().min(1, 'SMTP Sender First Name is required'),
  senderLastName: z.string().min(1, 'SMTP Sender Last Name is required'),
  // Optional authentication
  username: z.string().optional(),
  password: z.string().optional(),
});

/**
 * Type definitions
 */
export type EmailConfig = z.infer<typeof EmailConfigSchema>;
export type SendGridConfig = z.infer<typeof SendGridConfigSchema>;
export type SmtpConfig = z.infer<typeof SmtpConfigSchema>;

/**
 * Union type for all provider configs
 */
export type EmailProviderConfig = SendGridConfig | SmtpConfig;
