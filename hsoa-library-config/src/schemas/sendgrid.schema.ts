import { z } from 'zod';

export const SendGridConfigSchema = z.object({
  apiKey: z.string().min(1, 'SendGrid API Key is required'),
  senderEmail: z.string().email('SendGrid Sender Email must be a valid email'),
  emailTemplateId: z.string().optional(),
});

export type SendGridConfig = z.infer<typeof SendGridConfigSchema>;
