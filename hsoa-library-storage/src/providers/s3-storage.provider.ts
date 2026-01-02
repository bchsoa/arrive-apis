import { Injectable } from '@nestjs/common';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  CopyObjectCommand,
  NoSuchKey,
  ObjectCannedACL,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { S3Config } from '@hsoa/hsoa-library-config';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import { StorageProvider } from '../abstracts/storage-provider.abstract';
import {
  DeleteOptions,
  FileMetadata,
  ListOptions,
  ListResult,
  SignedUrlOptions,
  SignedUrlType,
  UploadOptions,
} from '../types/storage.types';
import {
  ConfigurationError,
  CopyError,
  DeleteError,
  DownloadError,
  FileNotFoundError,
  ListError,
  MetadataError,
  SignedUrlError,
  UploadError,
} from '../errors/storage.errors';

@Injectable()
export class S3StorageProvider extends StorageProvider {
  private readonly s3Client: S3Client;
  private readonly config: S3Config;

  constructor(
    config: S3Config,
    private readonly logger: LoggerService,
  ) {
    super();
    this.config = config;

    if (!config.defaultBucket) {
      throw new ConfigurationError('Default S3 bucket is required');
    }

    // Initialize S3 client with configuration
    // Note: Credentials are optional - if not provided, AWS SDK will use:
    // - IAM role (when deployed to EC2/ECS/Lambda)
    // - Environment variables (AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_SESSION_TOKEN)
    // - AWS profile from ~/.aws/credentials
    interface ClientConfig {
      region: string;
      endpoint?: string;
      forcePathStyle?: boolean;
      credentials?: {
        accessKeyId: string;
        secretAccessKey: string;
        sessionToken?: string;
      };
    }

    const clientConfig: ClientConfig = {
      region: config.region,
      // Support for LocalStack/MinIO
      ...(config.endpoint && { endpoint: config.endpoint }),
      ...(config.forcePathStyle && { forcePathStyle: config.forcePathStyle }),
    };

    // Only include explicit credentials if provided
    // This allows IAM roles to work in cloud deployments
    if (config.accessKeyId && config.secretAccessKey) {
      clientConfig.credentials = {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
        ...(config.sessionToken && { sessionToken: config.sessionToken }),
      };
      this.logger.log(
        'Using explicit AWS credentials from config',
        // eslint-disable-next-line prettier/prettier
        S3StorageProvider.name
      );
    } else {
      this.logger.log(
        'Using AWS default credential provider chain (IAM role or environment)',
        // eslint-disable-next-line prettier/prettier
        S3StorageProvider.name
      );
    }

    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
    this.s3Client = new S3Client(clientConfig as any);

    this.logger.log(
      `S3StorageProvider initialized for region: ${config.region}, bucket: ${config.defaultBucket}`,
      // eslint-disable-next-line prettier/prettier
      S3StorageProvider.name
    );
  }

  /**
   * Upload a file to S3
   */
  async upload(buffer: Buffer, options: UploadOptions): Promise<FileMetadata> {
    const bucket = options.bucket || this.config.defaultBucket;

    try {
      this.logger.debug(
        `Uploading file: ${options.key} to bucket: ${bucket} (${buffer.length} bytes)`,
        // eslint-disable-next-line prettier/prettier
        S3StorageProvider.name
      );

      const command = new PutObjectCommand({
        Bucket: bucket,
        Key: options.key,
        Body: buffer,
        ContentType: options.contentType,
        Metadata: options.metadata,
        ACL: options.acl as ObjectCannedACL | undefined,
        CacheControl: options.cacheControl,
        ContentDisposition: options.contentDisposition,
      });

      const response = await this.s3Client.send(command);

      this.logger.log(
        `Successfully uploaded file: ${options.key}`,
        // eslint-disable-next-line prettier/prettier
        S3StorageProvider.name
      );

      return {
        key: options.key,
        bucket,
        size: buffer.length,
        contentType: options.contentType,
        etag: response.ETag,
        metadata: options.metadata,
      };
    } catch (error) {
      this.logger.error(
        `Failed to upload file: ${options.key}`,
        error instanceof Error ? error.stack : String(error),
        // eslint-disable-next-line prettier/prettier
        S3StorageProvider.name
      );
      throw new UploadError(options.key, error as Error);
    }
  }

  /**
   * Download a file from S3
   */
  async download(key: string, bucket?: string): Promise<Buffer> {
    const targetBucket = bucket || this.config.defaultBucket;

    try {
      this.logger.debug(
        `Downloading file: ${key} from bucket: ${targetBucket}`,
        // eslint-disable-next-line prettier/prettier
        S3StorageProvider.name
      );

      const command = new GetObjectCommand({
        Bucket: targetBucket,
        Key: key,
      });

      const response = await this.s3Client.send(command);

      if (!response.Body) {
        throw new DownloadError(key, new Error('Response body is empty'));
      }

      // Convert stream to buffer using AWS SDK utility
      const byteArray = await response.Body.transformToByteArray();
      const buffer = Buffer.from(byteArray);

      this.logger.log(
        `Successfully downloaded file: ${key} (${buffer.length} bytes)`,
        // eslint-disable-next-line prettier/prettier
        S3StorageProvider.name
      );

      return buffer;
    } catch (error) {
      if (
        error instanceof NoSuchKey ||
        (error instanceof Error && error.name === 'NoSuchKey')
      ) {
        throw new FileNotFoundError(key, targetBucket);
      }
      this.logger.error(
        `Failed to download file: ${key}`,
        error instanceof Error ? error.stack : String(error),
        // eslint-disable-next-line prettier/prettier
        S3StorageProvider.name
      );
      throw new DownloadError(key, error as Error);
    }
  }

  /**
   * Generate a signed URL for temporary access
   */
  async getSignedUrl(options: SignedUrlOptions): Promise<string> {
    const bucket = options.bucket || this.config.defaultBucket;
    const expiresIn = options.expiresIn || this.config.signedUrlExpiration;
    const operation = options.operation || SignedUrlType.GET;

    try {
      this.logger.debug(
        `Generating signed URL for: ${options.key}, operation: ${operation}, expires in: ${expiresIn}s`,
        // eslint-disable-next-line prettier/prettier
        S3StorageProvider.name
      );

      let command: GetObjectCommand | PutObjectCommand | DeleteObjectCommand;

      switch (operation) {
        case SignedUrlType.GET:
          command = new GetObjectCommand({
            Bucket: bucket,
            Key: options.key,
            ResponseContentDisposition: options.responseContentDisposition,
          });
          break;

        case SignedUrlType.PUT:
          command = new PutObjectCommand({
            Bucket: bucket,
            Key: options.key,
            ContentType: options.contentType,
          });
          break;

        case SignedUrlType.DELETE:
          command = new DeleteObjectCommand({
            Bucket: bucket,
            Key: options.key,
          });
          break;

        default:
          throw new SignedUrlError(
            options.key,
            new Error(`Unsupported operation: ${String(operation)}`),
          );
      }

      const signedUrl = await getSignedUrl(
        this.s3Client,
        command as Parameters<typeof getSignedUrl>[1],
        { expiresIn },
      );

      this.logger.log(
        `Successfully generated signed URL for: ${options.key}`,
        // eslint-disable-next-line prettier/prettier
        S3StorageProvider.name
      );

      return signedUrl;
    } catch (error) {
      this.logger.error(
        `Failed to generate signed URL for: ${options.key}`,
        error instanceof Error ? error.stack : String(error),
        // eslint-disable-next-line prettier/prettier
        S3StorageProvider.name
      );
      throw new SignedUrlError(options.key, error as Error);
    }
  }

  /**
   * Delete a file from S3
   */
  async delete(options: DeleteOptions): Promise<void> {
    const bucket = options.bucket || this.config.defaultBucket;

    try {
      this.logger.debug(
        `Deleting file: ${options.key} from bucket: ${bucket}`,
        // eslint-disable-next-line prettier/prettier
        S3StorageProvider.name
      );

      const command = new DeleteObjectCommand({
        Bucket: bucket,
        Key: options.key,
      });

      await this.s3Client.send(command);

      this.logger.log(
        `Successfully deleted file: ${options.key}`,
        // eslint-disable-next-line prettier/prettier
        S3StorageProvider.name
      );
    } catch (error) {
      this.logger.error(
        `Failed to delete file: ${options.key}`,
        error instanceof Error ? error.stack : String(error),
        // eslint-disable-next-line prettier/prettier
        S3StorageProvider.name
      );
      throw new DeleteError(options.key, error as Error);
    }
  }

  /**
   * Check if a file exists in S3
   */
  async exists(key: string, bucket?: string): Promise<boolean> {
    const targetBucket = bucket || this.config.defaultBucket;

    try {
      this.logger.debug(
        `Checking existence of file: ${key} in bucket: ${targetBucket}`,
        // eslint-disable-next-line prettier/prettier
        S3StorageProvider.name
      );

      const command = new HeadObjectCommand({
        Bucket: targetBucket,
        Key: key,
      });

      await this.s3Client.send(command);

      this.logger.debug(
        `File exists: ${key}`,
        // eslint-disable-next-line prettier/prettier
        S3StorageProvider.name
      );
      return true;
    } catch (error) {
      if (
        error instanceof NoSuchKey ||
        (error instanceof Error &&
          (error.name === 'NoSuchKey' || error.name === 'NotFound'))
      ) {
        this.logger.debug(
          `File does not exist: ${key}`,
          // eslint-disable-next-line prettier/prettier
        S3StorageProvider.name
        );
        return false;
      }
      // For other errors, rethrow
      this.logger.error(
        `Error checking file existence: ${key}`,
        error instanceof Error ? error.stack : String(error),
        // eslint-disable-next-line prettier/prettier
        S3StorageProvider.name
      );
      throw error;
    }
  }

  /**
   * Get file metadata without downloading the file
   */
  async getMetadata(key: string, bucket?: string): Promise<FileMetadata> {
    const targetBucket = bucket || this.config.defaultBucket;

    try {
      this.logger.debug(
        `Getting metadata for file: ${key} from bucket: ${targetBucket}`,
        // eslint-disable-next-line prettier/prettier
        S3StorageProvider.name
      );

      const command = new HeadObjectCommand({
        Bucket: targetBucket,
        Key: key,
      });

      const response = await this.s3Client.send(command);

      const metadata: FileMetadata = {
        key,
        bucket: targetBucket,
        size: response.ContentLength || 0,
        contentType: response.ContentType,
        etag: response.ETag,
        lastModified: response.LastModified,
        metadata: response.Metadata,
      };

      this.logger.log(
        `Successfully retrieved metadata for: ${key}`,
        // eslint-disable-next-line prettier/prettier
        S3StorageProvider.name
      );

      return metadata;
    } catch (error) {
      if (
        error instanceof NoSuchKey ||
        (error instanceof Error && error.name === 'NoSuchKey')
      ) {
        throw new FileNotFoundError(key, targetBucket);
      }
      this.logger.error(
        `Failed to get metadata for: ${key}`,
        error instanceof Error ? error.stack : String(error),
        // eslint-disable-next-line prettier/prettier
        S3StorageProvider.name
      );
      throw new MetadataError(key, error as Error);
    }
  }

  /**
   * List files in a bucket with optional prefix filtering
   */
  async list(options: ListOptions): Promise<ListResult> {
    const bucket = options.bucket || this.config.defaultBucket;

    try {
      this.logger.debug(
        `Listing files in bucket: ${bucket}, prefix: ${options.prefix || 'none'}`,
        // eslint-disable-next-line prettier/prettier
        S3StorageProvider.name
      );

      const command = new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: options.prefix,
        MaxKeys: options.maxKeys,
        ContinuationToken: options.continuationToken,
        Delimiter: options.delimiter,
      });

      const response = await this.s3Client.send(command);

      const files: FileMetadata[] = (response.Contents || []).map((item) => ({
        key: item.Key || '',
        bucket,
        size: item.Size || 0,
        etag: item.ETag,
        lastModified: item.LastModified,
      }));

      const result: ListResult = {
        files,
        isTruncated: response.IsTruncated || false,
        nextContinuationToken: response.NextContinuationToken,
        commonPrefixes: (response.CommonPrefixes || []).map(
          (p) => p.Prefix || '',
        ),
      };

      this.logger.log(
        `Successfully listed ${files.length} files from bucket: ${bucket}`,
        // eslint-disable-next-line prettier/prettier
        S3StorageProvider.name
      );

      return result;
    } catch (error) {
      this.logger.error(
        `Failed to list files in bucket: ${bucket}`,
        error instanceof Error ? error.stack : String(error),
        // eslint-disable-next-line prettier/prettier
        S3StorageProvider.name
      );
      throw new ListError(bucket, error as Error);
    }
  }

  /**
   * Copy a file from one location to another
   */
  async copy(
    sourceKey: string,
    destinationKey: string,
    sourceBucket?: string,
    destBucket?: string,
  ): Promise<FileMetadata> {
    const srcBucket = sourceBucket || this.config.defaultBucket;
    const dstBucket = destBucket || this.config.defaultBucket;

    try {
      this.logger.debug(
        `Copying file from ${srcBucket}/${sourceKey} to ${dstBucket}/${destinationKey}`,
        // eslint-disable-next-line prettier/prettier
        S3StorageProvider.name
      );

      const command = new CopyObjectCommand({
        Bucket: dstBucket,
        Key: destinationKey,
        CopySource: `${srcBucket}/${sourceKey}`,
      });

      await this.s3Client.send(command);

      this.logger.log(
        `Successfully copied file from ${sourceKey} to ${destinationKey}`,
        // eslint-disable-next-line prettier/prettier
        S3StorageProvider.name
      );

      // Get metadata of the copied file
      return await this.getMetadata(destinationKey, dstBucket);
    } catch (error) {
      this.logger.error(
        `Failed to copy file from ${sourceKey} to ${destinationKey}`,
        error instanceof Error ? error.stack : String(error),
        // eslint-disable-next-line prettier/prettier
        S3StorageProvider.name
      );
      throw new CopyError(sourceKey, destinationKey, error as Error);
    }
  }

  /**
   * Update file metadata
   */
  async updateMetadata(
    key: string,
    metadata: Record<string, string>,
    bucket?: string,
  ): Promise<void> {
    const targetBucket = bucket || this.config.defaultBucket;

    try {
      this.logger.debug(
        `Updating metadata for file: ${key} in bucket: ${targetBucket}`,
        // eslint-disable-next-line prettier/prettier
        S3StorageProvider.name
      );

      // S3 requires copying the object to itself to update metadata
      const command = new CopyObjectCommand({
        Bucket: targetBucket,
        Key: key,
        CopySource: `${targetBucket}/${key}`,
        Metadata: metadata,
        MetadataDirective: 'REPLACE',
      });

      await this.s3Client.send(command);

      this.logger.log(
        `Successfully updated metadata for: ${key}`,
        // eslint-disable-next-line prettier/prettier
        S3StorageProvider.name
      );
    } catch (error) {
      this.logger.error(
        `Failed to update metadata for: ${key}`,
        error instanceof Error ? error.stack : String(error),
        // eslint-disable-next-line prettier/prettier
        S3StorageProvider.name
      );
      throw new MetadataError(key, error as Error);
    }
  }
}
