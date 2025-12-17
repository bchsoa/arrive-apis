import { z } from 'zod';

export const SendGridConfigSchema = z.object({
  apiKey: z.string().min(1, 'SendGrid API Key is required'),
  senderEmail: z.string().email('SendGrid Sender Email must be a valid email'),
  baaEmailTemplateId: z
    .string()
    .startsWith(
      'd-',
      'BAA Email Template ID must be a valid SendGrid template ID starting with d-',
    ),
});

export type SendGridConfig = z.infer<typeof SendGridConfigSchema>;
