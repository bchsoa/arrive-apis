// ============================================================================
// NestJS Module (for dependency injection)
// ============================================================================
export { StorageModule } from './storage.module';

// ============================================================================
// Abstract Classes (for DI and extension)
// ============================================================================
export { StorageProvider } from './abstracts/storage-provider.abstract';

// ============================================================================
// Services (concrete implementations)
// ============================================================================
export { StorageService } from './services/storage.service';
export { S3StorageProvider } from './providers/s3-storage.provider';

// ============================================================================
// Type Definitions (for TypeScript type safety)
// ============================================================================
export type {
  UploadOptions,
  FileMetadata,
  SignedUrlOptions,
  DeleteOptions,
  ListOptions,
  ListResult,
} from './types/storage.types';

// Enums need regular export (they exist at runtime)
export { SignedUrlType } from './types/storage.types';

// ============================================================================
// Error Classes (for error handling)
// ============================================================================
export {
  StorageError,
  FileNotFoundError,
  UploadError,
  DownloadError,
  DeleteError,
  SignedUrlError,
  ConfigurationError,
  InvalidFileError,
  ListError,
  CopyError,
  MetadataError,
} from './errors/storage.errors';
