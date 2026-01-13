import { z } from 'zod';

export const SendGridConfigSchema = z.object({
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

export type SendGridConfig = z.infer<typeof SendGridConfigSchema>;
