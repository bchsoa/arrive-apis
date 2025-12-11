/* eslint-disable @typescript-eslint/unbound-method */
import { S3StorageProvider } from './s3-storage.provider';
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
import type { S3Config } from '@hsoa/hsoa-library-config';
import { StorageProvider as StorageProviderEnum } from '@hsoa/hsoa-library-config';
import {
  ConfigurationError,
  FileNotFoundError,
  UploadError,
  DownloadError,
  DeleteError,
  SignedUrlError,
  ListError,
  CopyError,
  MetadataError,
} from '../errors/storage.errors';
import { SignedUrlType } from '../types/storage.types';

// Mock AWS SDK
jest.mock('@aws-sdk/client-s3');
jest.mock('@aws-sdk/s3-request-presigner');

describe('S3StorageProvider', () => {
  let provider: S3StorageProvider;
  let mockS3Client: jest.Mocked<S3Client>;
  const mockConfig: S3Config = {
    provider: StorageProviderEnum.S3,
    accessKeyId: 'test-access-key',
    secretAccessKey: 'test-secret-key',
    region: 'us-east-1',
    defaultBucket: 'test-bucket',
    signedUrlExpiration: 3600,
  };

  beforeEach(() => {
    jest.clearAllMocks();

    // Mock S3Client
    mockS3Client = {
      send: jest.fn(),
    } as unknown as jest.Mocked<S3Client>;

    (S3Client as jest.MockedClass<typeof S3Client>).mockImplementation(
      () => mockS3Client,
    );
  });

  describe('constructor', () => {
    it('should create provider with valid configuration', () => {
      provider = new S3StorageProvider(mockConfig);

      expect(provider).toBeInstanceOf(S3StorageProvider);
      expect(S3Client).toHaveBeenCalledWith({
        region: 'us-east-1',
        credentials: {
          accessKeyId: 'test-access-key',
          secretAccessKey: 'test-secret-key',
        },
      });
    });

    it('should create provider with LocalStack configuration', () => {
      const localStackConfig: S3Config = {
        ...mockConfig,
        endpoint: 'http://localhost:4566',
        forcePathStyle: true,
      };

      provider = new S3StorageProvider(localStackConfig);

      expect(S3Client).toHaveBeenCalledWith({
        region: 'us-east-1',
        credentials: {
          accessKeyId: 'test-access-key',
          secretAccessKey: 'test-secret-key',
        },
        endpoint: 'http://localhost:4566',
        forcePathStyle: true,
      });
    });

    it('should throw ConfigurationError when credentials are missing', () => {
      const invalidConfig = {
        ...mockConfig,
        accessKeyId: '',
      };

      expect(() => new S3StorageProvider(invalidConfig)).toThrow(
        ConfigurationError,
      );
      expect(() => new S3StorageProvider(invalidConfig)).toThrow(
        'AWS credentials (accessKeyId and secretAccessKey) are required',
      );
    });

    it('should throw ConfigurationError when bucket is missing', () => {
      const invalidConfig = {
        ...mockConfig,
        defaultBucket: '',
      };

      expect(() => new S3StorageProvider(invalidConfig)).toThrow(
        ConfigurationError,
      );
      expect(() => new S3StorageProvider(invalidConfig)).toThrow(
        'Default S3 bucket is required',
      );
    });
  });

  describe('upload', () => {
    beforeEach(() => {
      provider = new S3StorageProvider(mockConfig);
    });

    it('should upload file successfully', async () => {
      const buffer = Buffer.from('test content');
      const mockResponse = { ETag: '"test-etag"' };

      mockS3Client.send.mockResolvedValueOnce(mockResponse);

      const result = await provider.upload(buffer, {
        key: 'test/file.txt',
        contentType: 'text/plain',
      });

      expect(mockS3Client.send).toHaveBeenCalledWith(
        expect.any(PutObjectCommand),
      );
      expect(result).toEqual({
        key: 'test/file.txt',
        bucket: 'test-bucket',
        size: buffer.length,
        contentType: 'text/plain',
        etag: '"test-etag"',
        metadata: undefined,
      });
    });

    it('should upload to custom bucket', async () => {
      const buffer = Buffer.from('test content');
      mockS3Client.send.mockResolvedValueOnce({ ETag: '"test-etag"' });

      const result = await provider.upload(buffer, {
        key: 'test/file.txt',
        bucket: 'custom-bucket',
      });

      expect(mockS3Client.send).toHaveBeenCalled();
      expect(result.bucket).toBe('custom-bucket');
    });

    it('should upload with metadata', async () => {
      const buffer = Buffer.from('test content');
      mockS3Client.send.mockResolvedValueOnce({ ETag: '"test-etag"' });

      const result = await provider.upload(buffer, {
        key: 'test/file.txt',
        metadata: { userId: '123', version: '1' },
      });

      expect(mockS3Client.send).toHaveBeenCalled();
      expect(result.metadata).toEqual({ userId: '123', version: '1' });
    });

    it('should throw UploadError on failure', async () => {
      const buffer = Buffer.from('test content');
      mockS3Client.send.mockRejectedValueOnce(new Error('S3 error'));

      await expect(
        provider.upload(buffer, { key: 'test/file.txt' }),
      ).rejects.toThrow(UploadError);
    });
  });

  describe('download', () => {
    beforeEach(() => {
      provider = new S3StorageProvider(mockConfig);
    });

    it('should download file successfully', async () => {
      const mockBody = {
        transformToByteArray: jest
          .fn()
          .mockResolvedValue(new Uint8Array(Buffer.from('test content'))),
      };
      const mockResponse = { Body: mockBody };

      mockS3Client.send.mockResolvedValueOnce(mockResponse);

      const result = await provider.download('test/file.txt');

      expect(mockS3Client.send).toHaveBeenCalledWith(
        expect.any(GetObjectCommand),
      );
      expect(result).toBeInstanceOf(Buffer);
      expect(result.toString()).toBe('test content');
    });

    it('should download from custom bucket', async () => {
      const mockBody = {
        transformToByteArray: jest
          .fn()
          .mockResolvedValue(new Uint8Array(Buffer.from('test content'))),
      };
      mockS3Client.send.mockResolvedValueOnce({ Body: mockBody });

      const result = await provider.download('test/file.txt', 'custom-bucket');

      expect(mockS3Client.send).toHaveBeenCalled();
      expect(result.toString()).toBe('test content');
    });

    it('should throw FileNotFoundError when file does not exist', async () => {
      const error = new Error('NoSuchKey');
      error.name = 'NoSuchKey';
      mockS3Client.send.mockRejectedValueOnce(error);

      await expect(provider.download('nonexistent.txt')).rejects.toThrow(
        FileNotFoundError,
      );
    });

    it('should throw DownloadError on other failures', async () => {
      mockS3Client.send.mockRejectedValueOnce(new Error('S3 error'));

      await expect(provider.download('test/file.txt')).rejects.toThrow(
        DownloadError,
      );
    });
  });

  describe('getSignedUrl', () => {
    beforeEach(() => {
      provider = new S3StorageProvider(mockConfig);
      (getSignedUrl as jest.Mock).mockResolvedValue(
        'https://signed-url.example.com',
      );
    });

    it('should generate signed URL for GET operation', async () => {
      const result = await provider.getSignedUrl({
        key: 'test/file.txt',
      });

      expect(getSignedUrl).toHaveBeenCalledWith(
        mockS3Client,
        expect.any(GetObjectCommand),
        { expiresIn: 3600 },
      );
      expect(result).toBe('https://signed-url.example.com');
    });

    it('should generate signed URL for PUT operation', async () => {
      await provider.getSignedUrl({
        key: 'test/file.txt',
        operation: SignedUrlType.PUT,
        contentType: 'image/jpeg',
      });

      expect(getSignedUrl).toHaveBeenCalledWith(
        mockS3Client,
        expect.any(PutObjectCommand),
        { expiresIn: 3600 },
      );
    });

    it('should use custom expiration', async () => {
      await provider.getSignedUrl({
        key: 'test/file.txt',
        expiresIn: 7200,
      });

      expect(getSignedUrl).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        { expiresIn: 7200 },
      );
    });

    it('should throw SignedUrlError on failure', async () => {
      (getSignedUrl as jest.Mock).mockRejectedValueOnce(new Error('S3 error'));

      await expect(
        provider.getSignedUrl({ key: 'test/file.txt' }),
      ).rejects.toThrow(SignedUrlError);
    });
  });

  describe('delete', () => {
    beforeEach(() => {
      provider = new S3StorageProvider(mockConfig);
    });

    it('should delete file successfully', async () => {
      mockS3Client.send.mockResolvedValueOnce({});

      await provider.delete({ key: 'test/file.txt' });

      expect(mockS3Client.send).toHaveBeenCalledWith(
        expect.any(DeleteObjectCommand),
      );
    });

    it('should delete from custom bucket', async () => {
      mockS3Client.send.mockResolvedValueOnce({});

      await provider.delete({ key: 'test/file.txt', bucket: 'custom-bucket' });

      expect(mockS3Client.send).toHaveBeenCalled();
      // Successfully deleted without error
    });

    it('should throw DeleteError on failure', async () => {
      mockS3Client.send.mockRejectedValueOnce(new Error('S3 error'));

      await expect(provider.delete({ key: 'test/file.txt' })).rejects.toThrow(
        DeleteError,
      );
    });
  });

  describe('exists', () => {
    beforeEach(() => {
      provider = new S3StorageProvider(mockConfig);
    });

    it('should return true when file exists', async () => {
      mockS3Client.send.mockResolvedValueOnce({});

      const result = await provider.exists('test/file.txt');

      expect(mockS3Client.send).toHaveBeenCalledWith(
        expect.any(HeadObjectCommand),
      );
      expect(result).toBe(true);
    });

    it('should return false when file does not exist', async () => {
      const error = new Error('NoSuchKey');
      error.name = 'NoSuchKey';
      mockS3Client.send.mockRejectedValueOnce(error);

      const result = await provider.exists('nonexistent.txt');

      expect(result).toBe(false);
    });

    it('should throw error for non-NoSuchKey errors', async () => {
      mockS3Client.send.mockRejectedValueOnce(new Error('Access denied'));

      await expect(provider.exists('test/file.txt')).rejects.toThrow(
        'Access denied',
      );
    });
  });

  describe('getMetadata', () => {
    beforeEach(() => {
      provider = new S3StorageProvider(mockConfig);
    });

    it('should return file metadata', async () => {
      const mockResponse = {
        ContentLength: 1024,
        ContentType: 'text/plain',
        ETag: '"test-etag"',
        LastModified: new Date('2024-01-01'),
        Metadata: { userId: '123' },
      };

      mockS3Client.send.mockResolvedValueOnce(mockResponse);

      const result = await provider.getMetadata('test/file.txt');

      expect(mockS3Client.send).toHaveBeenCalledWith(
        expect.any(HeadObjectCommand),
      );
      expect(result).toEqual({
        key: 'test/file.txt',
        bucket: 'test-bucket',
        size: 1024,
        contentType: 'text/plain',
        etag: '"test-etag"',
        lastModified: new Date('2024-01-01'),
        metadata: { userId: '123' },
      });
    });

    it('should throw FileNotFoundError when file does not exist', async () => {
      const error = new Error('NoSuchKey');
      error.name = 'NoSuchKey';
      mockS3Client.send.mockRejectedValueOnce(error);

      await expect(provider.getMetadata('nonexistent.txt')).rejects.toThrow(
        FileNotFoundError,
      );
    });

    it('should throw MetadataError on other failures', async () => {
      mockS3Client.send.mockRejectedValueOnce(new Error('S3 error'));

      await expect(provider.getMetadata('test/file.txt')).rejects.toThrow(
        MetadataError,
      );
    });
  });

  describe('list', () => {
    beforeEach(() => {
      provider = new S3StorageProvider(mockConfig);
    });

    it('should list files successfully', async () => {
      const mockResponse = {
        Contents: [
          {
            Key: 'test/file1.txt',
            Size: 100,
            ETag: '"etag1"',
            LastModified: new Date('2024-01-01'),
          },
          {
            Key: 'test/file2.txt',
            Size: 200,
            ETag: '"etag2"',
            LastModified: new Date('2024-01-02'),
          },
        ],
        IsTruncated: false,
      };

      mockS3Client.send.mockResolvedValueOnce(mockResponse);

      const result = await provider.list({ prefix: 'test/' });

      expect(mockS3Client.send).toHaveBeenCalledWith(
        expect.any(ListObjectsV2Command),
      );
      expect(result.files).toHaveLength(2);
      expect(result.files[0].key).toBe('test/file1.txt');
      expect(result.isTruncated).toBe(false);
    });

    it('should list with pagination', async () => {
      const mockResponse = {
        Contents: [{ Key: 'file.txt', Size: 100 }],
        IsTruncated: true,
        NextContinuationToken: 'next-token',
      };

      mockS3Client.send.mockResolvedValueOnce(mockResponse);

      const result = await provider.list({
        maxKeys: 10,
        continuationToken: 'current-token',
      });

      expect(result.isTruncated).toBe(true);
      expect(result.nextContinuationToken).toBe('next-token');
    });

    it('should throw ListError on failure', async () => {
      mockS3Client.send.mockRejectedValueOnce(new Error('S3 error'));

      await expect(provider.list({})).rejects.toThrow(ListError);
    });
  });

  describe('copy', () => {
    beforeEach(() => {
      provider = new S3StorageProvider(mockConfig);
    });

    it('should copy file successfully', async () => {
      // Mock copy command
      mockS3Client.send.mockResolvedValueOnce({});

      // Mock getMetadata call
      mockS3Client.send.mockResolvedValueOnce({
        ContentLength: 1024,
        ContentType: 'text/plain',
        ETag: '"test-etag"',
      });

      const result = await provider.copy('source.txt', 'destination.txt');

      expect(mockS3Client.send).toHaveBeenCalledWith(
        expect.any(CopyObjectCommand),
      );
      expect(result.key).toBe('destination.txt');
    });

    it('should copy between buckets', async () => {
      mockS3Client.send.mockResolvedValueOnce({});
      mockS3Client.send.mockResolvedValueOnce({
        ContentLength: 1024,
        ContentType: 'text/plain',
      });

      const result = await provider.copy(
        'source.txt',
        'destination.txt',
        'source-bucket',
        'dest-bucket',
      );

      expect(mockS3Client.send).toHaveBeenCalledTimes(2); // Copy + GetMetadata
      expect(result.key).toBe('destination.txt');
    });

    it('should throw CopyError on failure', async () => {
      mockS3Client.send.mockRejectedValueOnce(new Error('S3 error'));

      await expect(
        provider.copy('source.txt', 'destination.txt'),
      ).rejects.toThrow(CopyError);
    });
  });

  describe('updateMetadata', () => {
    beforeEach(() => {
      provider = new S3StorageProvider(mockConfig);
    });

    it('should update metadata successfully', async () => {
      mockS3Client.send.mockResolvedValueOnce({});

      await provider.updateMetadata('test/file.txt', { userId: '456' });

      expect(mockS3Client.send).toHaveBeenCalled();
      // Successfully updated without error
    });

    it('should throw MetadataError on failure', async () => {
      mockS3Client.send.mockRejectedValueOnce(new Error('S3 error'));

      await expect(
        provider.updateMetadata('test/file.txt', { userId: '456' }),
      ).rejects.toThrow(MetadataError);
    });
  });
});
