import { z } from 'zod';
import { GlobalConfigSchema } from './global.schema';
import { DatabaseConfigSchema } from './database.schema';

export const AuthServiceConfigSchema = z.object({
  global: GlobalConfigSchema,
  database: DatabaseConfigSchema,
  service: z.object({
    port: z.number().int().min(1).max(65535),
    disableAuth: z.boolean(),
  }),
});

export type AuthServiceConfig = z.infer<typeof AuthServiceConfigSchema>;
