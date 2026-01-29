import { z } from 'zod';

export const DocuSignConfigSchema = z.object({
  integrationKey: z.string().min(1, 'DocuSign Integration Key is required'),
  userId: z.string().min(1, 'DocuSign User ID is required'),
  authServer: z.string().url('DocuSign Auth Server must be a valid URL'),
  apiHost: z.string().url('DocuSign API Host must be a valid URL'),
  apiVersion: z.string(),
  scopes: z.array(z.string()),
  redirectUri: z.string().url(),
  privateKeyBase64: z.string().min(1, 'DocuSign Private Key is required'),
  baaTemplateId: z.string().min(1, 'DocuSign BAA Template ID is required'),
  phmLambdaUrl: z.string().url('PHM Lambda URL must be a valid URL'),
  phmLambdaApiKey: z.string().optional().nullable(),
  numCoBuyersAllowed: z.number().int().positive(),
});

export type DocuSignConfig = z.infer<typeof DocuSignConfigSchema>;
