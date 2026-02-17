import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
} from 'class-validator';
import { ConfigSchema, EnvVar } from './config-schema';
import { IsValue, IsBoolean } from '@hsoa/hsoa-library-commons';

/**
 * Storage provider types
 */
export enum StorageProvider {
  S3 = 's3',
  AZURE_BLOB = 'azure-blob',
  GCP_STORAGE = 'gcp-storage',
}

/**
 * Base storage configuration
 */
export class StorageConfig extends ConfigSchema {
  @IsEnum(StorageProvider)
  @EnvVar('STORAGE_PROVIDER')
  provider: StorageProvider;

  @IsString()
  @EnvVar('AWS_S3_BUCKET') // these should be renamed to STORAGE_ prefixes if we decide to implement another storage provider
  defaultBucket: string;

  @IsString()
  @EnvVar('AWS_REGION', 'us-east-1') // these should be renamed to STORAGE_ prefixes if we decide to implement another storage provider
  region: string;

  @IsString()
  @MinLength(32)
  @EnvVar('STORAGE_SIGNING_SECRET')
  signingSecret: string;
}

/**
 * AWS S3-specific configuration
 */
export class S3Config extends StorageConfig {
  @IsValue(StorageProvider.S3)
  @EnvVar('STORAGE_PROVIDER')
  provider: StorageProvider = StorageProvider.S3;

  @IsString()
  @IsOptional()
  @EnvVar('AWS_ACCESS_KEY_ID')
  accessKeyId?: string; // Optional for IAM role usage

  @IsString()
  @IsOptional()
  @EnvVar('AWS_SECRET_ACCESS_KEY')
  secretAccessKey?: string; // Optional for IAM role usage

  @IsString()
  @IsOptional()
  @EnvVar('AWS_SESSION_TOKEN')
  sessionToken?: string; // For AWS SSO/temporary credentials

  @IsString()
  @IsOptional()
  @EnvVar('AWS_S3_ENDPOINT')
  endpoint?: string; // For LocalStack/MinIO

  @IsBoolean()
  @EnvVar('AWS_S3_FORCE_PATH_STYLE', false)
  forcePathStyle: boolean; // For LocalStack/MinIO

  @IsNumber()
  @Min(1)
  @Max(604800)
  @EnvVar('AWS_S3_SIGNED_URL_EXPIRATION', 3600)
  signedUrlExpiration: number; // 1 hour default, max 7 days (604800 seconds)
}
