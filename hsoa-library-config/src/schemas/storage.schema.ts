import { z } from 'zod';

/**
 * Storage provider types
 */
export enum StorageProvider {
  S3 = 's3',
  AZURE_BLOB = 'azure-blob',
  GCP_STORAGE = 'gcp-storage',
}

/**
 * Base storage configuration schema
 */
export const StorageConfigSchema = z.object({
  provider: z.nativeEnum(StorageProvider),
  defaultBucket: z.string().min(1, 'Default bucket is required'),
  region: z.string().min(1, 'Region is required'),
  signingSecret: z
    .string()
    .min(
      32,
      'STORAGE_SIGNING_SECRET is required and should be at least 32 characters',
    ),
});

/**
 * AWS S3-specific configuration schema
 */
export const S3ConfigSchema = StorageConfigSchema.extend({
  provider: z.literal(StorageProvider.S3),
  accessKeyId: z.string().min(1, 'AWS Access Key ID is required').optional(), // Optional for IAM role usage
  secretAccessKey: z
    .string()
    .min(1, 'AWS Secret Access Key is required')
    .optional(), // Optional for IAM role usage
  sessionToken: z.string().optional(), // For AWS SSO/temporary credentials
  region: z.string().min(1, 'AWS Region is required'),
  defaultBucket: z.string().min(1, 'Default S3 bucket is required'),
  endpoint: z.string().url().optional(), // For LocalStack/MinIO
  forcePathStyle: z.boolean().optional(), // For LocalStack/MinIO
  signedUrlExpiration: z.number().int().min(1).max(604800).default(3600), // 1 hour default, max 7 days (604800 seconds)
});

/**
 * Type definitions
 */
export type StorageConfig = z.infer<typeof StorageConfigSchema>;
export type S3Config = z.infer<typeof S3ConfigSchema>;

/**
 * Union type for all provider configs (extensible for future providers)
 */
export type StorageProviderConfig = S3Config; // | AzureBlobConfig | GcpStorageConfig (future)
