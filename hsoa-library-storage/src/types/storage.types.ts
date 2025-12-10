/**
 * Options for uploading a file
 */
export interface UploadOptions {
  key: string;
  bucket?: string;
  contentType?: string;
  metadata?: Record<string, string>;
  acl?: string;
  cacheControl?: string;
  contentDisposition?: string;
}

/**
 * Metadata about a stored file
 */
export interface FileMetadata {
  key: string;
  bucket: string;
  size: number;
  contentType?: string;
  etag?: string;
  lastModified?: Date;
  metadata?: Record<string, string>;
}

/**
 * Type of signed URL to generate
 */
export enum SignedUrlType {
  GET = 'getObject',
  PUT = 'putObject',
  DELETE = 'deleteObject',
}

/**
 * Options for generating a signed URL
 */
export interface SignedUrlOptions {
  key: string;
  bucket?: string;
  expiresIn?: number;
  operation?: SignedUrlType;
  contentType?: string;
  responseContentDisposition?: string;
}

/**
 * Options for deleting a file
 */
export interface DeleteOptions {
  key: string;
  bucket?: string;
}

/**
 * Options for listing files
 */
export interface ListOptions {
  bucket?: string;
  prefix?: string;
  maxKeys?: number;
  continuationToken?: string;
  delimiter?: string;
}

/**
 * Result from a list operation
 */
export interface ListResult {
  files: FileMetadata[];
  isTruncated: boolean;
  nextContinuationToken?: string;
  commonPrefixes?: string[];
}
