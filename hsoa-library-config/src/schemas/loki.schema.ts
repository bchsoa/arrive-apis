import { z } from 'zod';

export const LokiConfigSchema = z.object({
  host: z.string().min(1, 'Loki host is required'),
  userName: z.string().min(1, 'Loki username is required'),
  password: z.string().min(1, 'Loki password is required'),
  appName: z.string().min(1, 'Application name is required'),
  logLevel: z.string().min(1, 'Log level is required'),
  isConfigured: z.boolean(),
});

export type LokiConfig = z.infer<typeof LokiConfigSchema>;
