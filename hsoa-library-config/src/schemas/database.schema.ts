import { z } from 'zod';

export const DatabaseConfigSchema = z.object({
  host: z.string().min(1, 'Database host is required'),
  port: z.number().int().min(1).max(65535),
  name: z.string().min(1, 'Database name is required'),
  schema: z.string().min(1, 'Database schema is required'),
  user: z.string().min(1, 'Database user is required'),
  password: z.string().min(1, 'Database password is required'),
  ssl: z.boolean(),
  synchronize: z.boolean(),
  logging: z.boolean(),
});

export type DatabaseConfig = z.infer<typeof DatabaseConfigSchema>;
