import { z } from 'zod';

/**
 * PostHog configuration schema with validation
 */
export const PostHogConfigSchema = z.object({
  enabled: z.boolean().default(true),
  apiKey: z.string().min(1, 'PostHog API key is required'),
  host: z.string().url('PostHog host must be a valid URL').default('https://us.i.posthog.com'),
  flushAt: z.number().positive().default(1),
  flushInterval: z.number().min(0).default(0),
});

export type PostHogConfig = z.infer<typeof PostHogConfigSchema>;