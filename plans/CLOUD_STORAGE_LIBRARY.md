# Cloud Storage Library Implementation Plan

## Overview

Create a generic cloud storage library (`hsoa-library-storage`) that provides a unified interface for managing files in cloud storage services. Initially supports AWS S3, with extensibility for future providers (Azure Blob Storage, Google Cloud Storage).

## Library Information

**Name**: `hsoa-library-storage`

**Initial Consumer**: `hsoa-microservice-documents`

**Pattern**: Factory pattern with provider-specific implementations

**Configuration**: Managed by `@hsoa/hsoa-library-config`

## Architecture Decision: Abstract Classes vs Interfaces

**Why Abstract Classes?**

This library uses **abstract classes** instead of TypeScript interfaces for the following reasons:

1. **NestJS Module Exports**: NestJS modules can only export **classes**, not interfaces or types. Since we want to export the `StorageProvider` contract through the module system, it must be a class.

2. **Dependency Injection**: Abstract classes work seamlessly with NestJS's dependency injection system, while interfaces are erased at runtime and cannot be used as injection tokens.

3. **Runtime Type Checking**: Abstract classes exist at runtime, enabling better error messages and debugging, whereas interfaces are purely compile-time constructs.

4. **Extensibility**: Concrete implementations extend the abstract class, providing a clear inheritance chain and enabling polymorphism.

**What Gets Exported:**
- `StorageProvider` (abstract class) - The contract
- `StorageService` (concrete class) - Main service extending abstract class
- Type interfaces (`FileMetadata`, `UploadOptions`, etc.) - Data structures
- Error classes - For error handling
- `StorageModule` - NestJS module

---

## Phase 1: Configuration Schema (hsoa-library-config)

### 1.1 Create Storage Configuration Schema

**File**: `hsoa-library-config/src/schemas/storage.schema.ts`

```typescript
import { z } from 'zod';

// Storage provider types
export enum StorageProvider {
  S3 = 's3',
  AZURE_BLOB = 'azure-blob',
  GCP_STORAGE = 'gcp-storage',
}

// Base storage configuration
export const StorageConfigSchema = z.object({
  provider: z.nativeEnum(StorageProvider),
  defaultBucket: z.string().min(1, 'Default bucket is required'),
  region: z.string().min(1, 'Region is required'),
});

// AWS S3-specific configuration
export const S3ConfigSchema = z.object({
  provider: z.literal(StorageProvider.S3),
  accessKeyId: z.string().min(1, 'AWS Access Key ID is required'),
  secretAccessKey: z.string().min(1, 'AWS Secret Access Key is required'),
  region: z.string().min(1, 'AWS Region is required'),
  defaultBucket: z.string().min(1, 'Default S3 bucket is required'),
  endpoint: z.string().url().optional(), // For LocalStack/MinIO
  forcePathStyle: z.boolean().optional(), // For LocalStack/MinIO
  signedUrlExpiration: z.number().int().min(1).max(604800).default(3600), // 1 hour default, max 7 days
});

export type StorageConfig = z.infer<typeof StorageConfigSchema>;
export type S3Config = z.infer<typeof S3ConfigSchema>;

// Union type for all provider configs (extensible)
export type ProviderConfig = S3Config; // | AzureBlobConfig | GcpStorageConfig (future)
```

### 1.2 Add Storage Config to ConfigService

**File**: `hsoa-library-config/src/config.service.ts`

Add method:

```typescript
/**
 * Load and validate storage configuration
 */
getStorageConfig(serviceName: string): ProviderConfig {
  const provider = EnvLoader.getString('STORAGE_PROVIDER', 's3') as StorageProvider;

  if (provider === StorageProvider.S3) {
    const rawConfig = {
      provider: StorageProvider.S3,
      accessKeyId: EnvLoader.getString('AWS_ACCESS_KEY_ID'),
      secretAccessKey: EnvLoader.getString('AWS_SECRET_ACCESS_KEY'),
      region: EnvLoader.getString('AWS_REGION', 'us-east-1'),
      defaultBucket: EnvLoader.getString('AWS_S3_BUCKET'),
      endpoint: EnvLoader.getString('AWS_S3_ENDPOINT'), // Optional
      forcePathStyle: EnvLoader.parseBoolean('AWS_S3_FORCE_PATH_STYLE', false),
      signedUrlExpiration: EnvLoader.parseInt('AWS_S3_SIGNED_URL_EXPIRATION', 3600),
    };

    return ConfigValidator.validateOrExit(
      S3ConfigSchema,
      rawConfig as unknown,
      serviceName,
    );
  }

  throw new Error(`Unsupported storage provider: ${provider}`);
}
```

### 1.3 Environment Variables

**For AWS S3**:
```bash
# Storage Provider (s3, azure-blob, gcp-storage)
STORAGE_PROVIDER=s3

# AWS S3 Configuration
AWS_ACCESS_KEY_ID=your-access-key-id
AWS_SECRET_ACCESS_KEY=your-secret-access-key
AWS_REGION=us-east-1
AWS_S3_BUCKET=hsoa-documents-dev

# Optional: For local development with LocalStack
AWS_S3_ENDPOINT=http://localhost:4566
AWS_S3_FORCE_PATH_STYLE=true

# Signed URL expiration in seconds (default: 3600 = 1 hour)
AWS_S3_SIGNED_URL_EXPIRATION=3600
```

---

## Phase 2: Library Structure (hsoa-library-storage)

### 2.1 Directory Structure

```
hsoa-library-storage/
├── src/
│   ├── index.ts                          # Public exports
│   ├── storage.module.ts                 # NestJS module
│   ├── abstracts/
│   │   ├── storage-provider.abstract.ts  # Abstract provider class (exportable)
│   │   └── index.ts
│   ├── types/
│   │   ├── storage.types.ts              # Type definitions (FileMetadata, UploadOptions, etc.)
│   │   └── index.ts
│   ├── providers/
│   │   ├── s3/
│   │   │   ├── s3-storage.provider.ts    # S3 implementation
│   │   │   └── s3-storage.provider.spec.ts
│   │   └── index.ts
│   ├── services/
│   │   ├── storage.service.ts            # Main service (extends abstract)
│   │   └── storage.service.spec.ts
│   └── errors/
│       ├── storage.errors.ts             # Custom error classes
│       └── index.ts
├── package.json
├── tsconfig.json
└── README.md
```

**Note**: Using abstract classes instead of interfaces allows NestJS to export the provider contract through its module system.

### 2.2 Create Package from Template

Use the library template:

```bash
cd /Users/greggbolinger/Projects/hsoa/arrive-apis
nest new hsoa-library-storage
rm -rf hsoa-library-storage/.git
cp templates/library-package.json hsoa-library-storage/package.json
```

Update `package.json` name:
```json
{
  "name": "@hsoa/hsoa-library-storage",
  "dependencies": {
    "@hsoa/hsoa-library-config": "workspace:*",
    "@aws-sdk/client-s3": "catalog:",
    "@aws-sdk/s3-request-presigner": "catalog:",
    // ... other deps
  }
}
```

**Add to pnpm catalogs** (`pnpm-workspace.yaml`):
```yaml
catalogs:
  default:
    '@aws-sdk/client-s3': ^3.515.0
    '@aws-sdk/s3-request-presigner': ^3.515.0
```

---

## Phase 3: Core Types and Abstract Classes

### 3.1 Type Definitions

**File**: `src/types/storage.types.ts`

```typescript
/**
 * Metadata for a stored file
 */
export interface FileMetadata {
  key: string;
  bucket: string;
  size: number;
  contentType: string;
  etag: string;
  lastModified: Date;
  url?: string; // Public URL if bucket allows
}

/**
 * Options for uploading a file
 */
export interface UploadOptions {
  bucket?: string; // Override default bucket
  key: string; // File path/key in bucket
  contentType?: string;
  metadata?: Record<string, string>; // Custom metadata
  acl?: 'private' | 'public-read' | 'public-read-write' | 'authenticated-read';
  cacheControl?: string; // e.g., 'max-age=31536000'
}

/**
 * Options for generating signed URLs
 */
export interface SignedUrlOptions {
  bucket?: string;
  key: string;
  expiresIn?: number; // Seconds (overrides default)
  operation?: 'getObject' | 'putObject'; // Get or upload
  contentType?: string; // For putObject
}

/**
 * Options for deleting a file
 */
export interface DeleteOptions {
  bucket?: string;
  key: string;
}

/**
 * Options for listing files
 */
export interface ListOptions {
  bucket?: string;
  prefix?: string; // Filter by prefix
  maxKeys?: number; // Limit results
  continuationToken?: string; // For pagination
}

/**
 * Result from listing files
 */
export interface ListResult {
  files: FileMetadata[];
  continuationToken?: string; // For next page
  hasMore: boolean;
}
```

**File**: `src/types/index.ts`

```typescript
export * from './storage.types';
```

### 3.2 Abstract Storage Provider

**File**: `src/abstracts/storage-provider.abstract.ts`

```typescript
import {
  FileMetadata,
  UploadOptions,
  SignedUrlOptions,
  DeleteOptions,
  ListOptions,
  ListResult,
} from '../types';

/**
 * Abstract base class for storage providers
 *
 * This abstract class defines the contract that all storage providers must implement.
 * Using an abstract class instead of an interface allows NestJS to export this through
 * its module system and enables proper dependency injection.
 *
 * All provider implementations (S3, Azure Blob, GCP Storage) must extend this class.
 */
export abstract class StorageProvider {
  /**
   * Upload a file to storage
   * @param buffer File content as a Buffer
   * @param options Upload options including key, content type, etc.
   * @returns Metadata of the uploaded file
   */
  abstract upload(buffer: Buffer, options: UploadOptions): Promise<FileMetadata>;

  /**
   * Upload a stream to storage
   * @param stream Readable stream of file content
   * @param options Upload options including key, content type, etc.
   * @returns Metadata of the uploaded file
   */
  abstract uploadStream(
    stream: NodeJS.ReadableStream,
    options: UploadOptions,
  ): Promise<FileMetadata>;

  /**
   * Download a file from storage
   * @param key File key/path in storage
   * @param bucket Optional bucket override
   * @returns File content as a Buffer
   */
  abstract download(key: string, bucket?: string): Promise<Buffer>;

  /**
   * Get a signed URL for temporary access to a file
   * @param options Signed URL options
   * @returns Signed URL string
   */
  abstract getSignedUrl(options: SignedUrlOptions): Promise<string>;

  /**
   * Delete a file from storage
   * @param options Delete options
   */
  abstract delete(options: DeleteOptions): Promise<void>;

  /**
   * Check if a file exists in storage
   * @param key File key/path
   * @param bucket Optional bucket override
   * @returns True if file exists, false otherwise
   */
  abstract exists(key: string, bucket?: string): Promise<boolean>;

  /**
   * Get file metadata without downloading the file
   * @param key File key/path
   * @param bucket Optional bucket override
   * @returns File metadata
   */
  abstract getMetadata(key: string, bucket?: string): Promise<FileMetadata>;

  /**
   * List files in storage with optional filtering
   * @param options List options including prefix, pagination
   * @returns List of files with pagination info
   */
  abstract list(options: ListOptions): Promise<ListResult>;

  /**
   * Copy a file within or between buckets
   * @param sourceKey Source file key
   * @param destinationKey Destination file key
   * @param sourceBucket Optional source bucket override
   * @param destBucket Optional destination bucket override
   * @returns Metadata of the copied file
   */
  abstract copy(
    sourceKey: string,
    destinationKey: string,
    sourceBucket?: string,
    destBucket?: string,
  ): Promise<FileMetadata>;

  /**
   * Update file metadata or ACL
   * @param key File key/path
   * @param metadata New metadata to set
   * @param bucket Optional bucket override
   */
  abstract updateMetadata(
    key: string,
    metadata: Record<string, string>,
    bucket?: string,
  ): Promise<void>;
}
```

**File**: `src/abstracts/index.ts`

```typescript
export * from './storage-provider.abstract';
```

### 3.2 Custom Error Classes

**File**: `src/errors/storage.errors.ts`

```typescript
export class StorageError extends Error {
  constructor(message: string, public readonly cause?: Error) {
    super(message);
    this.name = 'StorageError';
  }
}

export class FileNotFoundError extends StorageError {
  constructor(key: string, bucket: string, cause?: Error) {
    super(`File not found: ${key} in bucket ${bucket}`, cause);
    this.name = 'FileNotFoundError';
  }
}

export class UploadError extends StorageError {
  constructor(key: string, bucket: string, cause?: Error) {
    super(`Failed to upload file: ${key} to bucket ${bucket}`, cause);
    this.name = 'UploadError';
  }
}

export class DownloadError extends StorageError {
  constructor(key: string, bucket: string, cause?: Error) {
    super(`Failed to download file: ${key} from bucket ${bucket}`, cause);
    this.name = 'DownloadError';
  }
}

export class DeleteError extends StorageError {
  constructor(key: string, bucket: string, cause?: Error) {
    super(`Failed to delete file: ${key} from bucket ${bucket}`, cause);
    this.name = 'DeleteError';
  }
}
```

---

## Phase 4: AWS S3 Provider Implementation

### 4.1 S3 Storage Provider

**File**: `src/providers/s3/s3-storage.provider.ts`

```typescript
import { Injectable, Logger } from '@nestjs/common';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  CopyObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { S3Config } from '@hsoa/hsoa-library-config';
import { StorageProvider } from '../../abstracts';
import {
  FileMetadata,
  UploadOptions,
  SignedUrlOptions,
  DeleteOptions,
  ListOptions,
  ListResult,
} from '../../types';
import {
  FileNotFoundError,
  UploadError,
  DownloadError,
  DeleteError,
  StorageError,
} from '../../errors';

@Injectable()
export class S3StorageProvider extends StorageProvider {
  private readonly logger = new Logger(S3StorageProvider.name);
  private readonly client: S3Client;
  private readonly defaultBucket: string;
  private readonly signedUrlExpiration: number;

  constructor(private readonly config: S3Config) {
    this.defaultBucket = config.defaultBucket;
    this.signedUrlExpiration = config.signedUrlExpiration;

    this.client = new S3Client({
      region: config.region,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
      endpoint: config.endpoint,
      forcePathStyle: config.forcePathStyle,
    });

    this.logger.log(`S3 Storage initialized: region=${config.region}, bucket=${this.defaultBucket}`);
  }

  async upload(buffer: Buffer, options: UploadOptions): Promise<FileMetadata> {
    const bucket = options.bucket || this.defaultBucket;

    try {
      const command = new PutObjectCommand({
        Bucket: bucket,
        Key: options.key,
        Body: buffer,
        ContentType: options.contentType || 'application/octet-stream',
        Metadata: options.metadata,
        ACL: options.acl,
        CacheControl: options.cacheControl,
      });

      const result = await this.client.send(command);

      this.logger.log(`Uploaded: ${options.key} to ${bucket} (${buffer.length} bytes)`);

      return {
        key: options.key,
        bucket,
        size: buffer.length,
        contentType: options.contentType || 'application/octet-stream',
        etag: result.ETag || '',
        lastModified: new Date(),
      };
    } catch (error) {
      this.logger.error(`Upload failed: ${options.key}`, error);
      throw new UploadError(options.key, bucket, error as Error);
    }
  }

  async uploadStream(stream: NodeJS.ReadableStream, options: UploadOptions): Promise<FileMetadata> {
    // Implementation similar to upload() but uses stream
    // ...
  }

  async download(key: string, bucket?: string): Promise<Buffer> {
    const targetBucket = bucket || this.defaultBucket;

    try {
      const command = new GetObjectCommand({
        Bucket: targetBucket,
        Key: key,
      });

      const result = await this.client.send(command);
      const chunks: Buffer[] = [];

      for await (const chunk of result.Body as any) {
        chunks.push(chunk);
      }

      this.logger.log(`Downloaded: ${key} from ${targetBucket}`);
      return Buffer.concat(chunks);
    } catch (error) {
      if (error.name === 'NoSuchKey') {
        throw new FileNotFoundError(key, targetBucket, error as Error);
      }
      throw new DownloadError(key, targetBucket, error as Error);
    }
  }

  async getSignedUrl(options: SignedUrlOptions): Promise<string> {
    const bucket = options.bucket || this.defaultBucket;
    const expiresIn = options.expiresIn || this.signedUrlExpiration;

    try {
      const command = options.operation === 'putObject'
        ? new PutObjectCommand({
            Bucket: bucket,
            Key: options.key,
            ContentType: options.contentType,
          })
        : new GetObjectCommand({
            Bucket: bucket,
            Key: options.key,
          });

      const url = await getSignedUrl(this.client, command, { expiresIn });

      this.logger.log(`Generated signed URL: ${options.key} (expires in ${expiresIn}s)`);
      return url;
    } catch (error) {
      this.logger.error(`Failed to generate signed URL: ${options.key}`, error);
      throw new StorageError(`Failed to generate signed URL for ${options.key}`, error as Error);
    }
  }

  async delete(options: DeleteOptions): Promise<void> {
    const bucket = options.bucket || this.defaultBucket;

    try {
      const command = new DeleteObjectCommand({
        Bucket: bucket,
        Key: options.key,
      });

      await this.client.send(command);
      this.logger.log(`Deleted: ${options.key} from ${bucket}`);
    } catch (error) {
      throw new DeleteError(options.key, bucket, error as Error);
    }
  }

  async exists(key: string, bucket?: string): Promise<boolean> {
    const targetBucket = bucket || this.defaultBucket;

    try {
      await this.getMetadata(key, targetBucket);
      return true;
    } catch (error) {
      if (error instanceof FileNotFoundError) {
        return false;
      }
      throw error;
    }
  }

  async getMetadata(key: string, bucket?: string): Promise<FileMetadata> {
    const targetBucket = bucket || this.defaultBucket;

    try {
      const command = new HeadObjectCommand({
        Bucket: targetBucket,
        Key: key,
      });

      const result = await this.client.send(command);

      return {
        key,
        bucket: targetBucket,
        size: result.ContentLength || 0,
        contentType: result.ContentType || 'application/octet-stream',
        etag: result.ETag || '',
        lastModified: result.LastModified || new Date(),
      };
    } catch (error) {
      if (error.name === 'NotFound') {
        throw new FileNotFoundError(key, targetBucket, error as Error);
      }
      throw new StorageError(`Failed to get metadata for ${key}`, error as Error);
    }
  }

  async list(options: ListOptions): Promise<ListResult> {
    const bucket = options.bucket || this.defaultBucket;

    try {
      const command = new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: options.prefix,
        MaxKeys: options.maxKeys,
        ContinuationToken: options.continuationToken,
      });

      const result = await this.client.send(command);

      const files: FileMetadata[] = (result.Contents || []).map(obj => ({
        key: obj.Key || '',
        bucket,
        size: obj.Size || 0,
        contentType: 'application/octet-stream', // S3 list doesn't return content type
        etag: obj.ETag || '',
        lastModified: obj.LastModified || new Date(),
      }));

      return {
        files,
        continuationToken: result.NextContinuationToken,
        hasMore: result.IsTruncated || false,
      };
    } catch (error) {
      throw new StorageError(`Failed to list files in ${bucket}`, error as Error);
    }
  }

  async copy(
    sourceKey: string,
    destinationKey: string,
    sourceBucket?: string,
    destBucket?: string
  ): Promise<FileMetadata> {
    const srcBucket = sourceBucket || this.defaultBucket;
    const dstBucket = destBucket || this.defaultBucket;

    try {
      const command = new CopyObjectCommand({
        Bucket: dstBucket,
        CopySource: `${srcBucket}/${sourceKey}`,
        Key: destinationKey,
      });

      const result = await this.client.send(command);

      this.logger.log(`Copied: ${sourceKey} -> ${destinationKey}`);

      // Get metadata of the newly copied file
      return await this.getMetadata(destinationKey, dstBucket);
    } catch (error) {
      throw new StorageError(`Failed to copy ${sourceKey} to ${destinationKey}`, error as Error);
    }
  }

  async updateMetadata(key: string, metadata: Record<string, string>, bucket?: string): Promise<void> {
    const targetBucket = bucket || this.defaultBucket;

    try {
      // S3 doesn't support direct metadata update, need to copy to itself
      const command = new CopyObjectCommand({
        Bucket: targetBucket,
        CopySource: `${targetBucket}/${key}`,
        Key: key,
        Metadata: metadata,
        MetadataDirective: 'REPLACE',
      });

      await this.client.send(command);
      this.logger.log(`Updated metadata: ${key} in ${targetBucket}`);
    } catch (error) {
      throw new StorageError(`Failed to update metadata for ${key}`, error as Error);
    }
  }
}
```

---

## Phase 5: Storage Service (Factory)

### 5.1 Main Storage Service

**File**: `src/services/storage.service.ts`

```typescript
import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService, StorageProvider as StorageProviderEnum } from '@hsoa/hsoa-library-config';
import { StorageProvider } from '../abstracts';
import {
  FileMetadata,
  UploadOptions,
  SignedUrlOptions,
  DeleteOptions,
  ListOptions,
  ListResult,
} from '../types';
import { S3StorageProvider } from '../providers/s3/s3-storage.provider';

/**
 * Main storage service that acts as a factory for different storage providers
 *
 * This service extends the StorageProvider abstract class, allowing it to be
 * exported through NestJS modules. It delegates all operations to the concrete
 * provider implementation based on configuration.
 */
@Injectable()
export class StorageService extends StorageProvider implements OnModuleInit {
  private provider: StorageProvider;

  constructor(private configService: ConfigService) {
    super(); // Required for extending abstract class
  }

  onModuleInit() {
    const config = this.configService.getStorageConfig('storage');

    // Factory pattern: Create provider based on configuration
    switch (config.provider) {
      case StorageProviderEnum.S3:
        this.provider = new S3StorageProvider(config);
        break;
      // Future providers:
      // case StorageProviderEnum.AZURE_BLOB:
      //   this.provider = new AzureBlobStorageProvider(config);
      //   break;
      // case StorageProviderEnum.GCP_STORAGE:
      //   this.provider = new GcpStorageProvider(config);
      //   break;
      default:
        throw new Error(`Unsupported storage provider: ${config.provider}`);
    }
  }

  // Delegate all methods to the provider
  async upload(buffer: Buffer, options: UploadOptions): Promise<FileMetadata> {
    return this.provider.upload(buffer, options);
  }

  async uploadStream(stream: NodeJS.ReadableStream, options: UploadOptions): Promise<FileMetadata> {
    return this.provider.uploadStream(stream, options);
  }

  async download(key: string, bucket?: string): Promise<Buffer> {
    return this.provider.download(key, bucket);
  }

  async getSignedUrl(options: SignedUrlOptions): Promise<string> {
    return this.provider.getSignedUrl(options);
  }

  async delete(options: DeleteOptions): Promise<void> {
    return this.provider.delete(options);
  }

  async exists(key: string, bucket?: string): Promise<boolean> {
    return this.provider.exists(key, bucket);
  }

  async getMetadata(key: string, bucket?: string): Promise<FileMetadata> {
    return this.provider.getMetadata(key, bucket);
  }

  async list(options: ListOptions): Promise<ListResult> {
    return this.provider.list(options);
  }

  async copy(
    sourceKey: string,
    destinationKey: string,
    sourceBucket?: string,
    destBucket?: string
  ): Promise<FileMetadata> {
    return this.provider.copy(sourceKey, destinationKey, sourceBucket, destBucket);
  }

  async updateMetadata(key: string, metadata: Record<string, string>, bucket?: string): Promise<void> {
    return this.provider.updateMetadata(key, metadata, bucket);
  }
}
```

### 5.2 NestJS Module

**File**: `src/storage.module.ts`

```typescript
import { Module, Global } from '@nestjs/common';
import { ConfigModule } from '@hsoa/hsoa-library-config';
import { StorageService } from './services/storage.service';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [StorageService],
  exports: [StorageService],
})
export class StorageModule {}
```

### 5.3 Library Exports

**File**: `src/index.ts`

```typescript
// Export the main service
export * from './services/storage.service';

// Export the abstract class for typing
export * from './abstracts';

// Export all types
export * from './types';

// Export errors for error handling
export * from './errors';

// Export the module
export * from './storage.module';
```

**Why Abstract Classes?**

NestJS modules can only export **classes**, not TypeScript interfaces or types. By using an abstract class for `StorageProvider`, we can:

1. ✅ Export it through the NestJS module system
2. ✅ Use it for dependency injection
3. ✅ Maintain type safety for consumers
4. ✅ Define the contract that all providers must follow

**Usage in Consuming Services**:

```typescript
import { StorageService, FileMetadata, UploadOptions } from '@hsoa/hsoa-library-storage';

@Injectable()
export class MyService {
  constructor(private storageService: StorageService) {}

  // storageService extends StorageProvider abstract class
  // Full type safety with autocomplete
}
```

---

## Phase 6: Integration with hsoa-microservice-documents

### 6.1 Add Dependency

**File**: `hsoa-microservice-documents/package.json`

```json
{
  "dependencies": {
    "@hsoa/hsoa-library-storage": "workspace:*"
  }
}
```

### 6.2 Import Module

**File**: `hsoa-microservice-documents/src/app.module.ts`

```typescript
import { StorageModule } from '@hsoa/hsoa-library-storage';

@Module({
  imports: [
    // ... other imports
    StorageModule,
  ],
})
export class AppModule {}
```

### 6.3 Environment Variables

**File**: `hsoa-microservice-documents/.env.example`

```bash
# -----------------------------------------------------------------------------
# Storage Configuration (AWS S3)
# -----------------------------------------------------------------------------
# Storage provider to use
STORAGE_PROVIDER=s3

# AWS S3 Configuration
AWS_ACCESS_KEY_ID=your-access-key-id
AWS_SECRET_ACCESS_KEY=your-secret-access-key
AWS_REGION=us-east-1
AWS_S3_BUCKET=hsoa-documents-dev

# Optional: Signed URL expiration (default: 3600 seconds = 1 hour)
AWS_S3_SIGNED_URL_EXPIRATION=3600

# Optional: For local development with LocalStack
# AWS_S3_ENDPOINT=http://localhost:4566
# AWS_S3_FORCE_PATH_STYLE=true
```

### 6.4 Usage Example

**File**: `hsoa-microservice-documents/src/modules/documents/documents.service.ts`

```typescript
import { Injectable } from '@nestjs/common';
import { StorageService, FileMetadata } from '@hsoa/hsoa-library-storage';

@Injectable()
export class DocumentsService {
  constructor(private storageService: StorageService) {}

  async uploadDocument(file: Express.Multer.File, documentId: string): Promise<FileMetadata> {
    const key = `documents/${documentId}/${file.originalname}`;

    return await this.storageService.upload(file.buffer, {
      key,
      contentType: file.mimetype,
      metadata: {
        originalName: file.originalname,
        uploadedBy: 'user-123', // From auth context
        documentId,
      },
    });
  }

  async getDocumentUrl(documentId: string, fileName: string, expiresIn?: number): Promise<string> {
    const key = `documents/${documentId}/${fileName}`;

    return await this.storageService.getSignedUrl({
      key,
      expiresIn: expiresIn || 3600, // 1 hour default
      operation: 'getObject',
    });
  }

  async deleteDocument(documentId: string, fileName: string): Promise<void> {
    const key = `documents/${documentId}/${fileName}`;

    await this.storageService.delete({ key });
  }

  async listDocuments(documentId: string): Promise<FileMetadata[]> {
    const result = await this.storageService.list({
      prefix: `documents/${documentId}/`,
    });

    return result.files;
  }

  async documentExists(documentId: string, fileName: string): Promise<boolean> {
    const key = `documents/${documentId}/${fileName}`;
    return await this.storageService.exists(key);
  }
}
```

---

## Phase 7: Testing

### 7.1 Unit Tests for S3Provider

**File**: `src/providers/s3/s3-storage.provider.spec.ts`

```typescript
describe('S3StorageProvider', () => {
  let provider: S3StorageProvider;
  let mockS3Client: jest.Mocked<S3Client>;

  beforeEach(() => {
    const config: S3Config = {
      provider: StorageProvider.S3,
      accessKeyId: 'test-key',
      secretAccessKey: 'test-secret',
      region: 'us-east-1',
      defaultBucket: 'test-bucket',
      signedUrlExpiration: 3600,
    };

    provider = new S3StorageProvider(config);
    // Mock S3Client methods...
  });

  describe('upload', () => {
    it('should upload a file successfully', async () => {
      // Test implementation
    });

    it('should throw UploadError on failure', async () => {
      // Test implementation
    });
  });

  describe('getSignedUrl', () => {
    it('should generate a signed URL for download', async () => {
      // Test implementation
    });

    it('should generate a signed URL for upload', async () => {
      // Test implementation
    });
  });

  // ... more tests
});
```

### 7.2 Integration Tests with LocalStack

Use LocalStack for local S3 testing:

```bash
docker run -d -p 4566:4566 localstack/localstack
```

Set environment variables for testing:
```bash
AWS_S3_ENDPOINT=http://localhost:4566
AWS_S3_FORCE_PATH_STYLE=true
```

### 7.3 Test Coverage Goals

- Unit test coverage: > 80%
- All error scenarios covered
- Edge cases (large files, special characters in keys, etc.)

---

## Phase 8: Documentation

### 8.1 Library README

**File**: `hsoa-library-storage/README.md`

Include:
- Installation instructions
- Configuration guide
- Usage examples for all operations
- Error handling examples
- Testing with LocalStack
- Future provider support

### 8.2 API Documentation

Generate TypeDoc documentation:

```bash
npx typedoc src/index.ts
```

---

## Phase 9: Future Extensibility

### 9.1 Adding Azure Blob Storage (Future)

1. Add Azure config schema to `storage.schema.ts`
2. Implement `AzureBlobStorageProvider` extending `StorageProvider` abstract class
3. Add to factory in `StorageService`
4. Add `@azure/storage-blob` to dependencies

### 9.2 Adding Google Cloud Storage (Future)

1. Add GCP config schema to `storage.schema.ts`
2. Implement `GcpStorageProvider` extending `StorageProvider` abstract class
3. Add to factory in `StorageService`
4. Add `@google-cloud/storage` to dependencies

---

## Implementation Checklist

### Configuration (hsoa-library-config)
- [ ] Create `storage.schema.ts` with S3Config
- [ ] Add `getStorageConfig()` to ConfigService
- [ ] Add storage config tests
- [ ] Update exports in `schemas/index.ts`

### Library Creation (hsoa-library-storage)
- [ ] Create library using NestJS CLI
- [ ] Set up package.json with dependencies
- [ ] Create directory structure (with `abstracts/` and `types/` folders)

### Core Implementation
- [ ] Create abstract `StorageProvider` class in `abstracts/`
- [ ] Define all type interfaces in `types/`
- [ ] Create custom error classes
- [ ] Implement S3StorageProvider (extends abstract class)
- [ ] Implement StorageService (extends abstract class, factory pattern)
- [ ] Create StorageModule
- [ ] Export all components through `index.ts`

### Testing
- [ ] Write unit tests for S3Provider
- [ ] Write unit tests for StorageService
- [ ] Set up LocalStack for integration tests
- [ ] Add integration tests

### Documentation
- [ ] Create comprehensive README
- [ ] Add JSDoc comments to all public methods
- [ ] Create usage examples
- [ ] Document error scenarios

### Integration
- [ ] Add to pnpm catalogs (AWS SDK packages)
- [ ] Add dependency to hsoa-microservice-documents
- [ ] Update documents service .env.example
- [ ] Create example usage in documents service
- [ ] Test end-to-end flow

### Validation
- [ ] All tests passing (>80% coverage)
- [ ] Build succeeds without errors
- [ ] TypeScript types correct
- [ ] Linting passes
- [ ] Successfully upload/download/delete in documents service

---

## Success Criteria

1. ✅ Library builds without errors
2. ✅ All unit tests pass (>80% coverage)
3. ✅ Integration tests with LocalStack pass
4. ✅ Can upload files to S3
5. ✅ Can generate signed URLs
6. ✅ Can download files from S3
7. ✅ Can delete files from S3
8. ✅ Can list files with prefix
9. ✅ Configuration validated at startup
10. ✅ Clear error messages for common issues
11. ✅ Successfully integrated with hsoa-microservice-documents
12. ✅ Documentation complete

---

## Estimated Timeline

- **Phase 1** (Configuration): 1-2 hours
- **Phase 2** (Library Setup): 1 hour
- **Phase 3** (Interfaces): 1 hour
- **Phase 4** (S3 Provider): 3-4 hours
- **Phase 5** (Storage Service): 1-2 hours
- **Phase 6** (Integration): 1-2 hours
- **Phase 7** (Testing): 3-4 hours
- **Phase 8** (Documentation): 1-2 hours

**Total**: ~14-20 hours

---

## Notes

- Start with core operations (upload, download, delete, signed URLs)
- Add advanced features (copy, list, metadata) once core is stable
- Use LocalStack for all local development/testing
- Consider adding file size limits in configuration
- Consider adding virus scanning integration hook (future)
- Consider adding image processing pipeline (future: thumbnails, etc.)
