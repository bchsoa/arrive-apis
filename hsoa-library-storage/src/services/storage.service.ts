import { Injectable } from '@nestjs/common';
import {
  ConfigService,
  StorageProvider as StorageProviderEnum,
} from '@hsoa/hsoa-library-config';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import { StorageProvider } from '../abstracts/storage-provider.abstract';
import { S3StorageProvider } from '../providers/s3-storage.provider';
import {
  DeleteOptions,
  FileMetadata,
  ListOptions,
  ListResult,
  SignedUrlOptions,
  UploadOptions,
} from '../types/storage.types';
import { ConfigurationError } from '../errors/storage.errors';

@Injectable()
export class StorageService extends StorageProvider {
  private readonly provider: StorageProvider;

  constructor(
    private readonly configService: ConfigService,
    private readonly logger: LoggerService,
  ) {
    super();

    // Get storage configuration from ConfigService
    const config = this.configService.getStorageConfig('storage');

    this.logger.log(
      `Initializing storage service with provider: ${config.provider}`,
      // eslint-disable-next-line prettier/prettier
      StorageService.name
    );

    // Factory: Create the appropriate provider based on configuration
    switch (config.provider) {
      case StorageProviderEnum.S3:
        this.provider = new S3StorageProvider(config, this.logger);
        break;

      // Future providers can be added here:
      // case StorageProviderEnum.AZURE_BLOB:
      //   this.provider = new AzureBlobStorageProvider(config);
      //   break;
      //
      // case StorageProviderEnum.GCP_STORAGE:
      //   this.provider = new GcpStorageProvider(config);
      //   break;

      default:
        throw new ConfigurationError(
          `Unsupported storage provider: ${String(config.provider)}`,
        );
    }

    this.logger.log(
      'Storage service initialized successfully',
      // eslint-disable-next-line prettier/prettier
      StorageService.name
    );
  }

  /**
   * Upload a file to storage
   * Delegates to the configured provider
   */
  async upload(buffer: Buffer, options: UploadOptions): Promise<FileMetadata> {
    return this.provider.upload(buffer, options);
  }

  /**
   * Download a file from storage
   * Delegates to the configured provider
   */
  async download(key: string, bucket?: string): Promise<Buffer> {
    return this.provider.download(key, bucket);
  }

  /**
   * Generate a signed URL for temporary access
   * Delegates to the configured provider
   */
  async getSignedUrl(options: SignedUrlOptions): Promise<string> {
    return this.provider.getSignedUrl(options);
  }

  /**
   * Delete a file from storage
   * Delegates to the configured provider
   */
  async delete(options: DeleteOptions): Promise<void> {
    return this.provider.delete(options);
  }

  /**
   * Check if a file exists in storage
   * Delegates to the configured provider
   */
  async exists(key: string, bucket?: string): Promise<boolean> {
    return this.provider.exists(key, bucket);
  }

  /**
   * Get file metadata without downloading the file
   * Delegates to the configured provider
   */
  async getMetadata(key: string, bucket?: string): Promise<FileMetadata> {
    return this.provider.getMetadata(key, bucket);
  }

  /**
   * List files in a bucket with optional prefix filtering
   * Delegates to the configured provider
   */
  async list(options: ListOptions): Promise<ListResult> {
    return this.provider.list(options);
  }

  /**
   * Copy a file from one location to another
   * Delegates to the configured provider
   */
  async copy(
    sourceKey: string,
    destinationKey: string,
    sourceBucket?: string,
    destBucket?: string,
  ): Promise<FileMetadata> {
    return this.provider.copy(
      sourceKey,
      destinationKey,
      sourceBucket,
      destBucket,
    );
  }

  /**
   * Update file metadata
   * Delegates to the configured provider
   */
  async updateMetadata(
    key: string,
    metadata: Record<string, string>,
    bucket?: string,
  ): Promise<void> {
    return this.provider.updateMetadata(key, metadata, bucket);
  }
}
