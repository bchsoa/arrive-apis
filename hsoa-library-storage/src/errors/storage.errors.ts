/**
 * Base error class for all storage-related errors
 */
export class StorageError extends Error {
  constructor(
    message: string,
    public readonly code?: string,
    public readonly statusCode?: number,
  ) {
    super(message);
    this.name = 'StorageError';
    Object.setPrototypeOf(this, StorageError.prototype);
  }
}

/**
 * Error thrown when a file is not found in storage
 */
export class FileNotFoundError extends StorageError {
  constructor(key: string, bucket?: string) {
    const message = bucket
      ? `File not found: ${key} in bucket ${bucket}`
      : `File not found: ${key}`;
    super(message, 'FILE_NOT_FOUND', 404);
    this.name = 'FileNotFoundError';
    Object.setPrototypeOf(this, FileNotFoundError.prototype);
  }
}

/**
 * Error thrown when an upload operation fails
 */
export class UploadError extends StorageError {
  constructor(key: string, originalError?: Error) {
    const message = `Failed to upload file: ${key}${originalError ? ` - ${originalError.message}` : ''}`;
    super(message, 'UPLOAD_FAILED', 500);
    this.name = 'UploadError';
    Object.setPrototypeOf(this, UploadError.prototype);
  }
}

/**
 * Error thrown when a download operation fails
 */
export class DownloadError extends StorageError {
  constructor(key: string, originalError?: Error) {
    const message = `Failed to download file: ${key}${originalError ? ` - ${originalError.message}` : ''}`;
    super(message, 'DOWNLOAD_FAILED', 500);
    this.name = 'DownloadError';
    Object.setPrototypeOf(this, DownloadError.prototype);
  }
}

/**
 * Error thrown when a delete operation fails
 */
export class DeleteError extends StorageError {
  constructor(key: string, originalError?: Error) {
    const message = `Failed to delete file: ${key}${originalError ? ` - ${originalError.message}` : ''}`;
    super(message, 'DELETE_FAILED', 500);
    this.name = 'DeleteError';
    Object.setPrototypeOf(this, DeleteError.prototype);
  }
}

/**
 * Error thrown when generating a signed URL fails
 */
export class SignedUrlError extends StorageError {
  constructor(key: string, originalError?: Error) {
    const message = `Failed to generate signed URL for: ${key}${originalError ? ` - ${originalError.message}` : ''}`;
    super(message, 'SIGNED_URL_FAILED', 500);
    this.name = 'SignedUrlError';
    Object.setPrototypeOf(this, SignedUrlError.prototype);
  }
}

/**
 * Error thrown when a configuration is invalid or missing
 */
export class ConfigurationError extends StorageError {
  constructor(message: string) {
    super(message, 'INVALID_CONFIGURATION', 500);
    this.name = 'ConfigurationError';
    Object.setPrototypeOf(this, ConfigurationError.prototype);
  }
}

/**
 * Error thrown when an invalid file or operation is attempted
 */
export class InvalidFileError extends StorageError {
  constructor(message: string) {
    super(message, 'INVALID_FILE', 400);
    this.name = 'InvalidFileError';
    Object.setPrototypeOf(this, InvalidFileError.prototype);
  }
}

/**
 * Error thrown when a list operation fails
 */
export class ListError extends StorageError {
  constructor(bucket: string, originalError?: Error) {
    const message = `Failed to list files in bucket: ${bucket}${originalError ? ` - ${originalError.message}` : ''}`;
    super(message, 'LIST_FAILED', 500);
    this.name = 'ListError';
    Object.setPrototypeOf(this, ListError.prototype);
  }
}

/**
 * Error thrown when a copy operation fails
 */
export class CopyError extends StorageError {
  constructor(
    sourceKey: string,
    destinationKey: string,
    originalError?: Error,
  ) {
    const message = `Failed to copy file from ${sourceKey} to ${destinationKey}${originalError ? ` - ${originalError.message}` : ''}`;
    super(message, 'COPY_FAILED', 500);
    this.name = 'CopyError';
    Object.setPrototypeOf(this, CopyError.prototype);
  }
}

/**
 * Error thrown when updating metadata fails
 */
export class MetadataError extends StorageError {
  constructor(key: string, originalError?: Error) {
    const message = `Failed to update metadata for file: ${key}${originalError ? ` - ${originalError.message}` : ''}`;
    super(message, 'METADATA_UPDATE_FAILED', 500);
    this.name = 'MetadataError';
    Object.setPrototypeOf(this, MetadataError.prototype);
  }
}
