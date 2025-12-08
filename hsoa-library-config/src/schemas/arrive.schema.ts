import { z } from 'zod';
import { GlobalConfigSchema } from './global.schema';
import { DocuSignConfigSchema } from './docusign.schema';

export const ArriveServiceConfigSchema = z.object({
  global: GlobalConfigSchema,
  docusign: DocuSignConfigSchema,
  service: z.object({
    port: z.number().int().min(1).max(65535),
    disableAuth: z.boolean(),
  }),
});

export type ArriveServiceConfig = z.infer<typeof ArriveServiceConfigSchema>;
