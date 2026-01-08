import { z } from 'zod';

// Service configuration schema
const ServiceConfigSchema = z.object({
  url: z.string().url(),
  port: z.number().int().min(1).max(65535),
});

// App configuration schema
const AppConfigSchema = z.object({
  url: z.string().url(),
  port: z.number().int().min(1).max(65535),
});

// All services schema
const ServicesSchema = z.object({
  arrive: ServiceConfigSchema,
  auth: ServiceConfigSchema,
  brokerage: ServiceConfigSchema,
  consumer: ServiceConfigSchema,
  messaging: ServiceConfigSchema,
  documents: ServiceConfigSchema,
});

const AppsSchema = z.object({
  agent: AppConfigSchema,
  buyer: AppConfigSchema,
});

// Cognito schema
export const CognitoSchema = z.object({
  userPoolId: z.string().min(1, 'Cognito User Pool ID is required'),
  clientId: z.string().min(1, 'Cognito Client ID is required'),
  region: z.string().min(1, 'Cognito Region is required'),
  authority: z.string().url(),
});

// Apps URL schema (for frontend apps)
export const AppsUrlSchema = z.object({
  agent: z.string().url(),
  buyer: z.string().url(),
});

export type CognitoConfig = z.infer<typeof CognitoSchema>;
export type AppConfig = z.infer<typeof AppConfigSchema>;
export type AppsUrlConfig = z.infer<typeof AppsUrlSchema>;

// Global configuration schema
export const GlobalConfigSchema = z.object({
  services: ServicesSchema,
  appServices: AppsSchema,
  environment: z.enum(['development', 'staging', 'production']),
});

export type GlobalConfig = z.infer<typeof GlobalConfigSchema>;
