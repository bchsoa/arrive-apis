import { z } from 'zod';

export const LokiConfigSchema = z.object({
  // Whether Loki logging is enabled (from LOKI_ENABLED env var)
  isEnabled: z.boolean(),
  // Required when isEnabled=true
  host: z.string().optional(),
  userName: z.string().optional(),
  password: z.string().optional(),
  appName: z.string().optional(),
  logLevel: z.string().optional(),
  // Optional labels for filtering in Grafana
  namespace: z.string().optional(),
  env: z.string().optional(),
});

export type LokiConfig = z.infer<typeof LokiConfigSchema>;
