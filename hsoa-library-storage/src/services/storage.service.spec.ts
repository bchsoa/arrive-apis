import { StorageService } from './storage.service';
import {
  ConfigService,
  StorageProvider as StorageProviderEnum,
} from '@hsoa/hsoa-library-config';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import { S3StorageProvider } from '../providers/s3-storage.provider';
import { ConfigurationError } from '../errors/storage.errors';
import { SignedUrlType } from '../types/storage.types';

// Mock the S3StorageProvider
jest.mock('../providers/s3-storage.provider');

describe('StorageService', () => {
  let service: StorageService;
  let mockConfigService: jest.Mocked<ConfigService>;
  let mockS3Provider: jest.Mocked<S3StorageProvider>;
  let mockLoggerService: jest.Mocked<LoggerService>;

  const mockS3Config = {
    provider: StorageProviderEnum.S3,
    accessKeyId: 'test-key',
    secretAccessKey: 'test-secret',
    region: 'us-east-1',
    defaultBucket: 'test-bucket',
    signedUrlExpiration: 3600,
    signingSecret: 'test-signing-secret',
  };

  beforeEach(() => {
    jest.clearAllMocks();

    // Create mock LoggerService
    mockLoggerService = {
      info: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
      debug: jest.fn(),
      verbose: jest.fn(),
      logWithCorrelation: jest.fn(),
      logWithMeta: jest.fn(),
    } as unknown as jest.Mocked<LoggerService>;

    // Create mock ConfigService
    mockConfigService = {
      getStorageConfig: jest.fn().mockReturnValue(mockS3Config),
    } as unknown as jest.Mocked<ConfigService>;

    // Create mock S3Provider instance
    mockS3Provider = {
      upload: jest.fn(),
      download: jest.fn(),
      getSignedUrl: jest.fn(),
      delete: jest.fn(),
      exists: jest.fn(),
      getMetadata: jest.fn(),
      list: jest.fn(),
      copy: jest.fn(),
      updateMetadata: jest.fn(),
    } as unknown as jest.Mocked<S3StorageProvider>;

    // Mock S3StorageProvider constructor
    (
      S3StorageProvider as jest.MockedClass<typeof S3StorageProvider>
    ).mockImplementation(() => mockS3Provider);
  });

  describe('constructor', () => {
    it('should create service with S3 provider', () => {
      service = new StorageService(mockConfigService, mockLoggerService);

      expect(mockConfigService.getStorageConfig).toHaveBeenCalledWith(
        'storage',
      );
      expect(S3StorageProvider).toHaveBeenCalledWith(
        mockS3Config,
        mockLoggerService,
      );
    });

    it('should throw ConfigurationError for unsupported provider', () => {
      const unsupportedConfig = {
        ...mockS3Config,
        provider: 'unsupported' as unknown as StorageProviderEnum,
      };

      // Mock config service to return unsupported provider
      const mockConfigWithBadProvider = {
        getStorageConfig: jest.fn().mockReturnValue(unsupportedConfig),
      } as unknown as jest.Mocked<ConfigService>;

      expect(
        () => new StorageService(mockConfigWithBadProvider, mockLoggerService),
      ).toThrow(ConfigurationError);
      expect(
        () => new StorageService(mockConfigWithBadProvider, mockLoggerService),
      ).toThrow('Unsupported storage provider: unsupported');
    });
  });

  describe('upload', () => {
    beforeEach(() => {
      service = new StorageService(mockConfigService, mockLoggerService);
    });

    it('should delegate upload to provider', async () => {
      const buffer = Buffer.from('test content');
      const options = { key: 'test/file.txt', contentType: 'text/plain' };
      const expectedResult = {
        key: 'test/file.txt',
        bucket: 'test-bucket',
        size: buffer.length,
        contentType: 'text/plain',
      };

      mockS3Provider.upload.mockResolvedValueOnce(expectedResult);

      const result = await service.upload(buffer, options);

      expect(mockS3Provider.upload).toHaveBeenCalledWith(buffer, options);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('download', () => {
    beforeEach(() => {
      service = new StorageService(mockConfigService, mockLoggerService);
    });

    it('should delegate download to provider', async () => {
      const expectedBuffer = Buffer.from('test content');

      mockS3Provider.download.mockResolvedValueOnce(expectedBuffer);

      const result = await service.download('test/file.txt');

      expect(mockS3Provider.download).toHaveBeenCalledWith(
        'test/file.txt',
        undefined,
      );
      expect(result).toEqual(expectedBuffer);
    });

    it('should download from custom bucket', async () => {
      const expectedBuffer = Buffer.from('test content');

      mockS3Provider.download.mockResolvedValueOnce(expectedBuffer);

      await service.download('test/file.txt', 'custom-bucket');

      expect(mockS3Provider.download).toHaveBeenCalledWith(
        'test/file.txt',
        'custom-bucket',
      );
    });
  });

  describe('getSignedUrl', () => {
    beforeEach(() => {
      service = new StorageService(mockConfigService, mockLoggerService);
    });

    it('should delegate getSignedUrl to provider', async () => {
      const options = {
        key: 'test/file.txt',
        expiresIn: 7200,
        operation: SignedUrlType.GET,
      };
      const expectedUrl = 'https://signed-url.example.com';

      mockS3Provider.getSignedUrl.mockResolvedValueOnce(expectedUrl);

      const result = await service.getSignedUrl(options);

      expect(mockS3Provider.getSignedUrl).toHaveBeenCalledWith(options);
      expect(result).toBe(expectedUrl);
    });
  });

  describe('delete', () => {
    beforeEach(() => {
      service = new StorageService(mockConfigService, mockLoggerService);
    });

    it('should delegate delete to provider', async () => {
      const options = { key: 'test/file.txt' };

      mockS3Provider.delete.mockResolvedValueOnce();

      await service.delete(options);

      expect(mockS3Provider.delete).toHaveBeenCalledWith(options);
    });
  });

  describe('exists', () => {
    beforeEach(() => {
      service = new StorageService(mockConfigService, mockLoggerService);
    });

    it('should delegate exists to provider', async () => {
      mockS3Provider.exists.mockResolvedValueOnce(true);

      const result = await service.exists('test/file.txt');

      expect(mockS3Provider.exists).toHaveBeenCalledWith(
        'test/file.txt',
        undefined,
      );
      expect(result).toBe(true);
    });

    it('should return false when file does not exist', async () => {
      mockS3Provider.exists.mockResolvedValueOnce(false);

      const result = await service.exists('nonexistent.txt');

      expect(result).toBe(false);
    });
  });

  describe('getMetadata', () => {
    beforeEach(() => {
      service = new StorageService(mockConfigService, mockLoggerService);
    });

    it('should delegate getMetadata to provider', async () => {
      const expectedMetadata = {
        key: 'test/file.txt',
        bucket: 'test-bucket',
        size: 1024,
        contentType: 'text/plain',
        etag: '"test-etag"',
      };

      mockS3Provider.getMetadata.mockResolvedValueOnce(expectedMetadata);

      const result = await service.getMetadata('test/file.txt');

      expect(mockS3Provider.getMetadata).toHaveBeenCalledWith(
        'test/file.txt',
        undefined,
      );
      expect(result).toEqual(expectedMetadata);
    });
  });

  describe('list', () => {
    beforeEach(() => {
      service = new StorageService(mockConfigService, mockLoggerService);
    });

    it('should delegate list to provider', async () => {
      const options = { prefix: 'test/', maxKeys: 10 };
      const expectedResult = {
        files: [
          {
            key: 'test/file1.txt',
            bucket: 'test-bucket',
            size: 100,
          },
        ],
        isTruncated: false,
      };

      mockS3Provider.list.mockResolvedValueOnce(expectedResult);

      const result = await service.list(options);

      expect(mockS3Provider.list).toHaveBeenCalledWith(options);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('copy', () => {
    beforeEach(() => {
      service = new StorageService(mockConfigService, mockLoggerService);
    });

    it('should delegate copy to provider', async () => {
      const expectedMetadata = {
        key: 'destination.txt',
        bucket: 'test-bucket',
        size: 1024,
      };

      mockS3Provider.copy.mockResolvedValueOnce(expectedMetadata);

      const result = await service.copy('source.txt', 'destination.txt');

      expect(mockS3Provider.copy).toHaveBeenCalledWith(
        'source.txt',
        'destination.txt',
        undefined,
        undefined,
      );
      expect(result).toEqual(expectedMetadata);
    });

    it('should copy between buckets', async () => {
      const expectedMetadata = {
        key: 'destination.txt',
        bucket: 'dest-bucket',
        size: 1024,
      };

      mockS3Provider.copy.mockResolvedValueOnce(expectedMetadata);

      await service.copy(
        'source.txt',
        'destination.txt',
        'source-bucket',
        'dest-bucket',
      );

      expect(mockS3Provider.copy).toHaveBeenCalledWith(
        'source.txt',
        'destination.txt',
        'source-bucket',
        'dest-bucket',
      );
    });
  });

  describe('updateMetadata', () => {
    beforeEach(() => {
      service = new StorageService(mockConfigService, mockLoggerService);
    });

    it('should delegate updateMetadata to provider', async () => {
      const metadata = { userId: '123', version: '2' };

      mockS3Provider.updateMetadata.mockResolvedValueOnce();

      await service.updateMetadata('test/file.txt', metadata);

      expect(mockS3Provider.updateMetadata).toHaveBeenCalledWith(
        'test/file.txt',
        metadata,
        undefined,
      );
    });

    it('should update metadata in custom bucket', async () => {
      const metadata = { userId: '123' };

      mockS3Provider.updateMetadata.mockResolvedValueOnce();

      await service.updateMetadata('test/file.txt', metadata, 'custom-bucket');

      expect(mockS3Provider.updateMetadata).toHaveBeenCalledWith(
        'test/file.txt',
        metadata,
        'custom-bucket',
      );
    });
  });
});
