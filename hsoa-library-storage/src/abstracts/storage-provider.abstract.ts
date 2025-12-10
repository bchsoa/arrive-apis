import {
  DeleteOptions,
  FileMetadata,
  ListOptions,
  ListResult,
  SignedUrlOptions,
  UploadOptions,
} from '../types/storage.types';

/**
 * Abstract base class for all storage providers.
 *
 * This class defines the contract that all storage providers must implement.
 * Using an abstract class instead of an interface allows NestJS to export
 * and inject this type through its module system.
 *
 * Concrete implementations (S3StorageProvider, AzureBlobProvider, etc.)
 * must extend this class and provide implementations for all methods.
 */
export abstract class StorageProvider {
  /**
   * Upload a file to storage
   * @param buffer - File content as a Buffer
   * @param options - Upload configuration including key, bucket, contentType, etc.
   * @returns File metadata including key, size, etag, etc.
   */
  abstract upload(
    buffer: Buffer,
    options: UploadOptions,
  ): Promise<FileMetadata>;

  /**
   * Download a file from storage
   * @param key - File key/path in the storage bucket
   * @param bucket - Optional bucket name (defaults to configured default bucket)
   * @returns File content as a Buffer
   */
  abstract download(key: string, bucket?: string): Promise<Buffer>;

  /**
   * Generate a signed/temporary URL for file access
   * @param options - Configuration including key, bucket, expiration, operation type
   * @returns Signed URL string
   */
  abstract getSignedUrl(options: SignedUrlOptions): Promise<string>;

  /**
   * Delete a file from storage
   * @param options - Delete configuration including key and optional bucket
   * @returns void
   */
  abstract delete(options: DeleteOptions): Promise<void>;

  /**
   * Check if a file exists in storage
   * @param key - File key/path in the storage bucket
   * @param bucket - Optional bucket name (defaults to configured default bucket)
   * @returns true if file exists, false otherwise
   */
  abstract exists(key: string, bucket?: string): Promise<boolean>;

  /**
   * Get file metadata without downloading the file
   * @param key - File key/path in the storage bucket
   * @param bucket - Optional bucket name (defaults to configured default bucket)
   * @returns File metadata
   */
  abstract getMetadata(key: string, bucket?: string): Promise<FileMetadata>;

  /**
   * List files in a bucket with optional prefix filtering
   * @param options - List configuration including bucket, prefix, maxKeys, etc.
   * @returns List of file metadata and continuation token
   */
  abstract list(options: ListOptions): Promise<ListResult>;

  /**
   * Copy a file from one location to another
   * @param sourceKey - Source file key
   * @param destinationKey - Destination file key
   * @param sourceBucket - Optional source bucket (defaults to default bucket)
   * @param destBucket - Optional destination bucket (defaults to default bucket)
   * @returns Metadata of the copied file
   */
  abstract copy(
    sourceKey: string,
    destinationKey: string,
    sourceBucket?: string,
    destBucket?: string,
  ): Promise<FileMetadata>;

  /**
   * Update file metadata
   * @param key - File key/path in the storage bucket
   * @param metadata - New metadata to apply
   * @param bucket - Optional bucket name (defaults to configured default bucket)
   * @returns void
   */
  abstract updateMetadata(
    key: string,
    metadata: Record<string, string>,
    bucket?: string,
  ): Promise<void>;
}
