import { z } from 'zod';

/**
 * PostHog configuration schema with validation
 */
export const PostHogConfigSchema = z.object({
  enabled: z.boolean(),
  apiKey: z.string().min(1, 'PostHog API key is required'),
  host: z.string().url('PostHog host must be a valid URL'),
  flushAt: z.number().positive(),
  flushInterval: z.number().min(0),
});

export type PostHogConfig = z.infer<typeof PostHogConfigSchema>;
