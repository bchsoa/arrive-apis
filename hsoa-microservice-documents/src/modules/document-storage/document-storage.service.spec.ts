import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { DocumentStorageService } from './document-storage.service';
import { DocumentStorageEntity } from './entities/document-storage.entity';
import {
  CreateDocumentStorageRequest,
  FileType,
  StorageProvider as StorageProviderEnum,
  DownloadDocusignDocumentRequest,
} from '@hsoa/hsoa-api-documents';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { StorageProvider } from '@hsoa/hsoa-library-storage';
import {
  DocuSignApiError,
  DocumentNotFoundError,
} from './errors/document-retrieval.errors';
import { loggerProvider, LoggerService } from '@hsoa/hsoa-library-logging';
import jwt, { VerifyCallback } from 'jsonwebtoken';
import { DocumentStorageConverter } from './converters/document-storage.converter';

describe('DocumentStorageService', () => {
  let service: DocumentStorageService;
  let mockConfigService: Pick<
    jest.Mocked<ConfigService>,
    | 'getEnvironment'
    | 'getLoggingConfig'
    | 'getDocuSignConfig'
    | 'getStorageConfig'
    | 'getServiceUrl'
  >;
  let mockRepository: {
    save: jest.Mock;
    find: jest.Mock;
    findOne: jest.Mock;
    remove: jest.Mock;
    update: jest.Mock;
    create: jest.Mock;
  };
  let mockStorageProvider: {
    upload: jest.Mock;
    getSignedUrl: jest.Mock;
  };

  const mockDocumentStorage = {
    id: 'storage-1',
    document: { id: 'doc-1' },
    documentId: 'doc-1',
    fileUrl: 's3://bucket/documents/file.pdf',
    fileSize: 102400,
    fileType: FileType.PDF,
    fileName: 'file.pdf',
    storageProviderCode: StorageProviderEnum.AWS_S3,
    checksum: 'abc123def456',
    versionNumber: 1,
    enabled: true,
    deleted: false,
    createdBy: 'system',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockDocuSignConfig = {
    integrationKey: 'test-integration-key',
    userId: 'test-user-id',
    scopes: ['signature', 'impersonation'],
    privateKeyBase64: Buffer.from('test-private-key').toString('base64'),
    authServer: 'https://account-d.docusign.com',
  };

  const mockStorageConfig = {
    provider: 's3',
    signingSecret: 'abcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyz',
  };

  beforeEach(async () => {
    // Mock config service
    mockConfigService = {
      getEnvironment: jest.fn().mockReturnValue('test'),
      getLoggingConfig: jest.fn().mockReturnValue({
        appName: 'test-document-storage-service',
        logLevel: 'debug',
      }),
      getDocuSignConfig: jest.fn().mockReturnValue(mockDocuSignConfig),
      getStorageConfig: jest.fn().mockReturnValue(mockStorageConfig),
      getServiceUrl: jest.fn().mockReturnValue('mock-service-url'),
    };

    mockRepository = {
      save: jest.fn(),
      find: jest.fn(),
      findOne: jest.fn(),
      remove: jest.fn(),
      update: jest.fn(),
      create: jest.fn(),
    };

    mockStorageProvider = {
      upload: jest.fn(),
      getSignedUrl: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DocumentStorageService,
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
        loggerProvider,
        LoggerService,
        {
          provide: getRepositoryToken(DocumentStorageEntity),
          useValue: mockRepository,
        },
        {
          provide: StorageProvider,
          useValue: mockStorageProvider,
        },
        {
          provide: DocumentStorageConverter,
          useValue: {
            // eslint-disable-next-line @typescript-eslint/no-unsafe-return
            convertToModel: jest.fn().mockImplementation((entity) => entity),
            convertManyToModels: jest
              .fn()
              // eslint-disable-next-line @typescript-eslint/no-unsafe-return
              .mockImplementation((entities) => entities),
          },
        },
      ],
    }).compile();

    service = module.get<DocumentStorageService>(DocumentStorageService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create document storage with provided data', async () => {
      // Arrange
      const request: CreateDocumentStorageRequest = {
        documentId: 'doc-1',
        fileUrl: 's3://bucket/documents/file.pdf',
        fileSize: 102400,
        fileType: FileType.PDF,
        fileName: 'file.pdf',
        storageProviderCode: StorageProviderEnum.AWS_S3,
        checksum: 'abc123def456',
        versionNumber: 1,
        createdBy: 'system',
      };

      mockRepository.save.mockResolvedValueOnce(mockDocumentStorage);

      // Act
      const result = await service.create(request);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('storage-1');
      expect(mockRepository.save).toHaveBeenCalled();
    });

    it('should use system as default createdBy if not provided', async () => {
      // Arrange
      const request: CreateDocumentStorageRequest = {
        documentId: 'doc-1',
        fileUrl: 's3://bucket/documents/file.pdf',
        fileSize: 102400,
        fileType: FileType.PDF,
        fileName: 'file.pdf',
        storageProviderCode: StorageProviderEnum.AWS_S3,
        checksum: 'abc123def456',
        versionNumber: 1,
        createdBy: '',
      };

      const createdEntity = {
        ...request,
        id: 'storage-1',
        createdBy: 'system',
        document: { id: 'doc-1' },
      };

      mockRepository.create.mockReturnValueOnce(createdEntity);
      mockRepository.save.mockResolvedValueOnce({
        ...mockDocumentStorage,
        createdBy: 'system',
      });

      // Act
      await service.create(request);

      // Assert
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      const savedEntity = mockRepository.save.mock.calls[0][0];
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      expect(savedEntity.createdBy).toBe('system');
    });
  });

  describe('findAll', () => {
    it('should return all document storages', async () => {
      // Arrange
      const storages = [
        mockDocumentStorage,
        { ...mockDocumentStorage, id: 'storage-2' },
      ];
      mockRepository.find.mockResolvedValueOnce(storages);

      // Act
      const result = await service.findAll();

      // Assert
      expect(result).toBeDefined();
      expect(result.documentStorages).toHaveLength(2);
      expect(mockRepository.find).toHaveBeenCalled();
    });

    it('should return empty array when no storages exist', async () => {
      // Arrange
      mockRepository.find.mockResolvedValueOnce([]);

      // Act
      const result = await service.findAll();

      // Assert
      expect(result.documentStorages).toHaveLength(0);
    });
  });

  describe('findOne', () => {
    it('should return document storage by ID', async () => {
      // Arrange
      mockRepository.findOne.mockResolvedValueOnce(mockDocumentStorage);

      // Act
      const result = await service.findOne('storage-1');

      // Assert
      expect(result).toBeDefined();
      expect(result.documentStorage).toBeDefined();
      expect(result.documentStorage.id).toBe('storage-1');
      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'storage-1', deleted: false },
      });
    });

    it('should throw NotFoundException when storage does not exist', async () => {
      // Arrange
      mockRepository.findOne.mockResolvedValueOnce(null);

      // Act & Assert
      await expect(service.findOne('non-existent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('should soft delete document storage', async () => {
      // Arrange
      mockRepository.update.mockResolvedValueOnce({ affected: 1, raw: [] });

      // Act
      await service.remove('storage-1');

      // Assert
      expect(mockRepository.update).toHaveBeenCalledWith('storage-1', {
        deleted: true,
        deletedAt: expect.any(Date) as Date,
      });
    });

    it('should silently succeed when storage to soft delete does not exist', async () => {
      // Arrange
      mockRepository.update.mockResolvedValueOnce({ affected: 0, raw: [] });

      // Act
      await service.remove('non-existent');

      // Assert
      expect(mockRepository.update).toHaveBeenCalledWith('non-existent', {
        deleted: true,
        deletedAt: expect.any(Date) as Date,
      });
    });
  });

  /* eslint-disable @typescript-eslint/no-unsafe-assignment */
  /* eslint-disable @typescript-eslint/no-unsafe-call */
  /* eslint-disable @typescript-eslint/no-unsafe-member-access */
  /* eslint-disable @typescript-eslint/no-require-imports */
  describe('getDocument', () => {
    let mockApiClient: any;

    beforeEach(() => {
      // Mock the DocuSign API client
      mockApiClient = {
        requestJWTUserToken: jest.fn(),
        addDefaultHeader: jest.fn(),
        getUserInfo: jest.fn(),
        setBasePath: jest.fn(),
        setOAuthBasePath: jest.fn(),
      };

      // Replace the apiClient in the service with our mock

      (service as any).apiClient = mockApiClient;
    });

    it('should successfully download a document from DocuSign', async () => {
      // Arrange
      const request = Object.assign(new DownloadDocusignDocumentRequest(), {
        envelopeId: 'envelope-123',
        documentId: 'doc-1',
      });

      const mockDocumentBuffer = Buffer.from('PDF content here');
      const mockAccessToken = 'mock-access-token';
      const mockUserInfo = {
        accounts: [
          {
            accountId: 'account-123',
            baseUri: 'https://demo.docusign.net',
          },
        ],
      };

      mockApiClient.requestJWTUserToken.mockResolvedValueOnce({
        body: { access_token: mockAccessToken },
      });
      mockApiClient.getUserInfo.mockResolvedValueOnce(mockUserInfo);

      // Mock the EnvelopesApi
      const mockEnvelopesApi = {
        getDocument: jest.fn().mockResolvedValueOnce(mockDocumentBuffer),
      };
      jest
        .spyOn(require('docusign-esign'), 'EnvelopesApi')
        .mockImplementation(() => mockEnvelopesApi);

      // Act
      const result = await service.getDocument(request);

      // Assert
      expect(result).toBeDefined();
      expect(result.content).toEqual(mockDocumentBuffer);
      expect(result.fileName).toContain('envelope-123');
      expect(result.fileName).toContain('doc-1');
      expect(result.fileSize).toBe(mockDocumentBuffer.length);
      expect(result.contentType).toBe('application/pdf');
      expect(mockApiClient.requestJWTUserToken).toHaveBeenCalled();
      expect(mockApiClient.getUserInfo).toHaveBeenCalledWith(mockAccessToken);
      expect(mockApiClient.setBasePath).toHaveBeenCalledWith(
        'https://demo.docusign.net/restapi',
      );
      expect(mockEnvelopesApi.getDocument).toHaveBeenCalledWith(
        'account-123',
        'envelope-123',
        'combined',
        {},
        undefined,
      );
    });

    it('should use "combined" as default documentId when not provided', async () => {
      // Arrange
      const request = Object.assign(new DownloadDocusignDocumentRequest(), {
        envelopeId: 'envelope-123',
      });

      const mockDocumentBuffer = Buffer.from('PDF content here');
      const mockAccessToken = 'mock-access-token';
      const mockUserInfo = {
        accounts: [
          {
            accountId: 'account-123',
            baseUri: 'https://demo.docusign.net',
          },
        ],
      };

      mockApiClient.requestJWTUserToken.mockResolvedValueOnce({
        body: { access_token: mockAccessToken },
      });
      mockApiClient.getUserInfo.mockResolvedValueOnce(mockUserInfo);

      const mockEnvelopesApi = {
        getDocument: jest.fn().mockResolvedValueOnce(mockDocumentBuffer),
      };
      jest
        .spyOn(require('docusign-esign'), 'EnvelopesApi')
        .mockImplementation(() => mockEnvelopesApi);

      // Act
      const result = await service.getDocument(request);

      // Assert
      expect(result.fileName).toContain('combined');
      expect(mockEnvelopesApi.getDocument).toHaveBeenCalledWith(
        'account-123',
        'envelope-123',
        'combined',
        {},
        undefined,
      );
    });

    it('should throw DocuSignApiError when envelopeId is missing', async () => {
      // Arrange
      const request = Object.assign(new DownloadDocusignDocumentRequest(), {
        envelopeId: '',
      });

      // Act & Assert
      // Note: Validation should ideally happen at controller/DTO level
      // This test verifies that invalid input causes an error during processing
      await expect(service.getDocument(request)).rejects.toThrow(
        DocuSignApiError,
      );
    });

    it('should throw DocuSignApiError when JWT authentication fails', async () => {
      // Arrange
      const request = Object.assign(new DownloadDocusignDocumentRequest(), {
        envelopeId: 'envelope-123',
      });

      mockApiClient.requestJWTUserToken.mockRejectedValueOnce(
        new Error('Authentication failed'),
      );

      // Act & Assert
      await expect(service.getDocument(request)).rejects.toThrow(
        DocuSignApiError,
      );
    });

    it('should throw DocuSignApiError when getUserInfo fails', async () => {
      // Arrange
      const request = Object.assign(new DownloadDocusignDocumentRequest(), {
        envelopeId: 'envelope-123',
      });

      const mockAccessToken = 'mock-access-token';
      mockApiClient.requestJWTUserToken.mockResolvedValueOnce({
        body: { access_token: mockAccessToken },
      });
      mockApiClient.getUserInfo.mockRejectedValueOnce(
        new Error('Failed to get user info'),
      );

      // Act & Assert
      await expect(service.getDocument(request)).rejects.toThrow(
        DocuSignApiError,
      );
    });

    it('should throw DocumentNotFoundError when document buffer is empty', async () => {
      // Arrange
      const request = Object.assign(new DownloadDocusignDocumentRequest(), {
        envelopeId: 'envelope-123',
        documentId: 'doc-1',
      });

      const mockAccessToken = 'mock-access-token';
      const mockUserInfo = {
        accounts: [
          {
            accountId: 'account-123',
            baseUri: 'https://demo.docusign.net',
          },
        ],
      };

      mockApiClient.requestJWTUserToken.mockResolvedValueOnce({
        body: { access_token: mockAccessToken },
      });
      mockApiClient.getUserInfo.mockResolvedValueOnce(mockUserInfo);

      const mockEnvelopesApi = {
        getDocument: jest.fn().mockResolvedValueOnce(Buffer.from('')),
      };
      jest
        .spyOn(require('docusign-esign'), 'EnvelopesApi')
        .mockImplementation(() => mockEnvelopesApi);

      // Act & Assert
      await expect(service.getDocument(request)).rejects.toThrow(
        DocumentNotFoundError,
      );
    });

    it('should throw DocuSignApiError when document download fails', async () => {
      // Arrange
      const request = Object.assign(new DownloadDocusignDocumentRequest(), {
        envelopeId: 'envelope-123',
      });

      const mockAccessToken = 'mock-access-token';
      const mockUserInfo = {
        accounts: [
          {
            accountId: 'account-123',
            baseUri: 'https://demo.docusign.net',
          },
        ],
      };

      mockApiClient.requestJWTUserToken.mockResolvedValueOnce({
        body: { access_token: mockAccessToken },
      });
      mockApiClient.getUserInfo.mockResolvedValueOnce(mockUserInfo);

      const mockEnvelopesApi = {
        getDocument: jest
          .fn()
          .mockRejectedValueOnce(new Error('Download failed')),
      };
      jest
        .spyOn(require('docusign-esign'), 'EnvelopesApi')
        .mockImplementation(() => mockEnvelopesApi);

      // Act & Assert
      await expect(service.getDocument(request)).rejects.toThrow(
        DocuSignApiError,
      );
    });

    it('should throw DocuSignApiError when private key is not configured', async () => {
      // Arrange
      const request = Object.assign(new DownloadDocusignDocumentRequest(), {
        envelopeId: 'envelope-123',
      });

      // Mock config without private key
      mockConfigService.getDocuSignConfig.mockReturnValueOnce({
        ...mockDocuSignConfig,
        privateKeyBase64: undefined,
      } as any as ReturnType<(typeof mockConfigService)['getDocuSignConfig']>);

      // Recreate service with new config
      const module: TestingModule = await Test.createTestingModule({
        providers: [
          DocumentStorageService,
          {
            provide: ConfigService,
            useValue: mockConfigService,
          },
          loggerProvider,
          LoggerService,
          {
            provide: getRepositoryToken(DocumentStorageEntity),
            useValue: mockRepository,
          },
          {
            provide: StorageProvider,
            useValue: mockStorageProvider,
          },
          {
            provide: DocumentStorageConverter,
            useValue: {
              // eslint-disable-next-line @typescript-eslint/no-unsafe-return
              convertToModel: jest.fn().mockImplementation((entity) => entity),
              convertManyToModels: jest
                .fn()
                // eslint-disable-next-line @typescript-eslint/no-unsafe-return
                .mockImplementation((entities) => entities),
            },
          },
        ],
      }).compile();

      const newService = module.get<DocumentStorageService>(
        DocumentStorageService,
      );

      (newService as any).apiClient = mockApiClient;

      // Act & Assert
      await expect(newService.getDocument(request)).rejects.toThrow(
        DocuSignApiError,
      );
    });

    it('should handle unexpected errors during document retrieval', async () => {
      // Arrange
      const request = Object.assign(new DownloadDocusignDocumentRequest(), {
        envelopeId: 'envelope-123',
      });

      mockApiClient.requestJWTUserToken.mockRejectedValueOnce('Unknown error');

      // Act & Assert
      await expect(service.getDocument(request)).rejects.toThrow(
        DocuSignApiError,
      );
    });
  });

  /* eslint-enable @typescript-eslint/no-unsafe-assignment */
  /* eslint-enable @typescript-eslint/no-unsafe-call */
  /* eslint-enable @typescript-eslint/no-unsafe-member-access */
  /* eslint-enable @typescript-eslint/no-require-imports */

  /* eslint-disable @typescript-eslint/no-unsafe-assignment */
  /* eslint-disable @typescript-eslint/no-unsafe-call */
  /* eslint-disable @typescript-eslint/no-unsafe-member-access */
  describe('uploadDocumentToS3', () => {
    it('should successfully upload a document to S3', async () => {
      // Arrange
      const documentId = 'doc-123';
      const envelopeId = 'envelope-456';
      const fileName = 'test-document.pdf';
      const buffer = Buffer.from('test content');
      const mockUploadResult = {
        bucket: 'test-bucket',
        key: `documents/${new Date().getFullYear()}/${documentId}/${envelopeId}/${fileName}`,
        etag: 'etag-123',
      };

      const mockSignedUrl = 'https://signed-url.s3.amazonaws.com/test';

      mockStorageProvider.upload.mockResolvedValueOnce(mockUploadResult);
      mockStorageProvider.getSignedUrl.mockResolvedValueOnce(mockSignedUrl);

      // Act
      const result = await (service as any).uploadDocumentToS3(
        documentId,
        envelopeId,
        fileName,
        buffer,
      );

      // Assert
      expect(result).toBeDefined();
      expect(result.bucket).toBe(mockUploadResult.bucket);
      expect(result.key).toBe(mockUploadResult.key);
      expect(result.s3Uri).toBe(
        `s3://${mockUploadResult.bucket}/${mockUploadResult.key}`,
      );
      expect(result.url).toBe(mockSignedUrl);
      expect(result.size).toBe(buffer.length);
      expect(result.contentType).toBe('application/pdf');
      expect(result.etag).toBe('etag-123');
      expect(mockStorageProvider.upload).toHaveBeenCalledWith(buffer, {
        key: expect.stringContaining(`${documentId}/${envelopeId}/${fileName}`),
        contentType: 'application/pdf',
        metadata: {
          envelopeId,
          originalFileName: fileName,
          uploadedAt: expect.any(String),
        },
      });
      expect(mockStorageProvider.getSignedUrl).toHaveBeenCalledWith({
        key: mockUploadResult.key,
        bucket: mockUploadResult.bucket,
        expiresIn: 604800, // 7 days
        operation: expect.any(String),
      });
    });

    it('should generate correct S3 key with year, documentId, and envelopeId', async () => {
      // Arrange
      const documentId = 'doc-789';
      const envelopeId = 'envelope-101';
      const fileName = 'agreement.pdf';
      const buffer = Buffer.from('pdf content');
      const currentYear = new Date().getFullYear();
      const expectedKey = `documents/${currentYear}/${documentId}/${envelopeId}/${fileName}`;

      mockStorageProvider.upload.mockResolvedValueOnce({
        bucket: 'my-bucket',
        key: expectedKey,
        etag: 'etag-456',
      });
      mockStorageProvider.getSignedUrl.mockResolvedValueOnce(
        'https://signed-url.com',
      );

      // Act
      await (service as any).uploadDocumentToS3(
        documentId,
        envelopeId,
        fileName,
        buffer,
      );

      // Assert
      expect(mockStorageProvider.upload).toHaveBeenCalledWith(
        buffer,
        expect.objectContaining({
          key: expectedKey,
        }),
      );
    });

    it('should include metadata with envelopeId and uploadedAt timestamp', async () => {
      // Arrange
      const documentId = 'doc-555';
      const envelopeId = 'envelope-999';
      const fileName = 'contract.pdf';
      const buffer = Buffer.from('contract content');

      mockStorageProvider.upload.mockResolvedValueOnce({
        bucket: 'bucket',
        key: 'key',
        etag: 'etag-789',
      });
      mockStorageProvider.getSignedUrl.mockResolvedValueOnce(
        'https://signed-url.com',
      );

      // Act
      await (service as any).uploadDocumentToS3(
        documentId,
        envelopeId,
        fileName,
        buffer,
      );

      // Assert
      expect(mockStorageProvider.upload).toHaveBeenCalledWith(
        buffer,
        expect.objectContaining({
          metadata: {
            envelopeId,
            originalFileName: fileName,
            uploadedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
          },
        }),
      );
    });

    it('should throw error when S3 upload fails', async () => {
      // Arrange
      const documentId = 'doc-error';
      const envelopeId = 'envelope-error';
      const fileName = 'error.pdf';
      const buffer = Buffer.from('content');
      const uploadError = new Error('S3 connection timeout');

      mockStorageProvider.upload.mockRejectedValueOnce(uploadError);

      // Act & Assert

      await expect(
        (service as any).uploadDocumentToS3(
          documentId,
          envelopeId,
          fileName,
          buffer,
        ),
      ).rejects.toThrow('S3 upload failed: S3 connection timeout');
    });

    it('should handle non-Error exceptions during upload', async () => {
      // Arrange
      const documentId = 'doc-string';
      const envelopeId = 'envelope-string';
      const fileName = 'string.pdf';
      const buffer = Buffer.from('content');

      mockStorageProvider.upload.mockRejectedValueOnce('String error');

      // Act & Assert

      await expect(
        (service as any).uploadDocumentToS3(
          documentId,
          envelopeId,
          fileName,
          buffer,
        ),
      ).rejects.toThrow('S3 upload failed: String error');
    });

    it('should log debug message on upload start', async () => {
      // Arrange
      const documentId = 'doc-log';
      const envelopeId = 'envelope-log';
      const fileName = 'log.pdf';
      const buffer = Buffer.from('log content');
      const loggerSpy = jest.spyOn(service['logger'], 'debug');

      mockStorageProvider.upload.mockResolvedValueOnce({
        bucket: 'bucket',
        key: 'key',
        etag: 'etag-log',
      });
      mockStorageProvider.getSignedUrl.mockResolvedValueOnce(
        'https://signed-url.com',
      );

      // Act
      await (service as any).uploadDocumentToS3(
        documentId,
        envelopeId,
        fileName,
        buffer,
      );

      // Assert
      expect(loggerSpy).toHaveBeenCalledWith(
        expect.stringContaining('Uploading document to S3'),
        'DocumentStorageService',
      );
    });

    it('should log success message after upload completes', async () => {
      // Arrange
      const documentId = 'doc-success';
      const envelopeId = 'envelope-success';
      const fileName = 'success.pdf';
      const buffer = Buffer.from('success content');
      const loggerSpy = jest.spyOn(service['logger'], 'info');

      mockStorageProvider.upload.mockResolvedValueOnce({
        bucket: 'test-bucket',
        key: 'test-key',
        etag: 'etag-success',
      });
      mockStorageProvider.getSignedUrl.mockResolvedValueOnce(
        'https://signed-url.com',
      );

      // Act
      await (service as any).uploadDocumentToS3(
        documentId,
        envelopeId,
        fileName,
        buffer,
      );

      // Assert
      expect(loggerSpy).toHaveBeenCalledWith(
        expect.stringContaining('Successfully uploaded document to S3'),
        'DocumentStorageService',
      );
    });

    it('should log error message when upload fails', async () => {
      // Arrange
      const documentId = 'doc-fail';
      const envelopeId = 'envelope-fail';
      const fileName = 'fail.pdf';
      const buffer = Buffer.from('fail content');
      const loggerSpy = jest.spyOn(service['logger'], 'error');
      const uploadError = new Error('Upload failed');

      mockStorageProvider.upload.mockRejectedValueOnce(uploadError);

      // Act
      try {
        await (service as any).uploadDocumentToS3(
          documentId,
          envelopeId,
          fileName,
          buffer,
        );
      } catch {
        // Expected to throw
      }

      // Assert
      expect(loggerSpy).toHaveBeenCalledWith(
        expect.stringContaining('Failed to upload document to S3'),
        expect.any(String),
        'DocumentStorageService',
      );
    });
  });
  /* eslint-enable @typescript-eslint/no-unsafe-assignment */
  /* eslint-enable @typescript-eslint/no-unsafe-call */
  /* eslint-enable @typescript-eslint/no-unsafe-member-access */

  describe('getCustomSignedUrlForDocument', () => {
    it('should generate a custom signed url with valid token', async () => {
      // Arrange
      const documentId = 'doc-123';
      const expiresIn = 3600; // 1 hour
      const mockSigningSecret = 'test-signing-secret';
      const mockServiceUrl = 'https://api.example.com';

      mockConfigService.getStorageConfig = jest.fn().mockReturnValue({
        signingSecret: mockSigningSecret,
      });
      mockConfigService.getServiceUrl = jest
        .fn()
        .mockReturnValue(mockServiceUrl);

      // Act
      const result = await service.getCustomSignedUrlForDocument(
        documentId,
        expiresIn,
      );

      // Assert
      expect(result).toBeDefined();
      expect(result).toContain(mockServiceUrl);
      expect(result).toContain('/documents/');
      expect(mockConfigService.getStorageConfig).toHaveBeenCalledWith(
        'documents',
      );
      expect(mockConfigService.getServiceUrl).toHaveBeenCalledWith('arrive');
    });

    it('should handle different expiresIn values', async () => {
      // Arrange
      const documentId = 'doc-456';
      const expiresInShort = 60; // 1 minute
      const expiresInLong = 86400; // 24 hours
      const mockSigningSecret = 'test-signing-secret';
      const mockServiceUrl = 'https://api.example.com';

      mockConfigService.getStorageConfig = jest.fn().mockReturnValue({
        signingSecret: mockSigningSecret,
      });
      mockConfigService.getServiceUrl = jest
        .fn()
        .mockReturnValue(mockServiceUrl);

      // Act
      const resultShort = await service.getCustomSignedUrlForDocument(
        documentId,
        expiresInShort,
      );
      const resultLong = await service.getCustomSignedUrlForDocument(
        documentId,
        expiresInLong,
      );

      // Assert
      expect(resultShort).toBeDefined();
      expect(resultLong).toBeDefined();
      expect(resultShort).toContain(mockServiceUrl);
      expect(resultLong).toContain(mockServiceUrl);
    });

    it('should generate a token with correct expiration time', async () => {
      // Arrange
      const documentId = 'doc-789';
      const expiresIn = 3600; // 1 hour
      const mockSigningSecret = 'test-signing-secret';
      const mockServiceUrl = 'https://api.example.com';
      const beforeTime = Math.floor(Date.now() / 1000);

      mockConfigService.getStorageConfig = jest.fn().mockReturnValue({
        signingSecret: mockSigningSecret,
      });
      mockConfigService.getServiceUrl = jest
        .fn()
        .mockReturnValue(mockServiceUrl);

      // Act
      const result = await service.getCustomSignedUrlForDocument(
        documentId,
        expiresIn,
      );
      const afterTime = Math.floor(Date.now() / 1000);

      // Assert
      expect(result).toBeDefined();

      // Extract token from URL path (format: ${baseUrl}/documents/${token})
      const url = new URL(result);
      const pathParts = url.pathname.split('/');
      const token = pathParts[pathParts.length - 1];
      expect(token).toBeDefined();
      expect(token).not.toBe('');

      // Verify token using jwt.verify
      let decoded: { exp: number; documentId: string } | undefined;
      let verifyError: Error | null = null;

      try {
        decoded = jwt.verify(token, mockSigningSecret) as {
          exp: number;
          documentId: string;
        };
      } catch (error) {
        verifyError = error as Error;
      }

      // Ensure no error occurred during verification
      expect(verifyError).toBeNull();
      expect(decoded).toBeDefined();
      expect(decoded?.documentId).toBe(documentId);
      expect(decoded?.exp).toBeDefined();

      // Verify expiration is approximately correct (within a few seconds tolerance)
      const expectedExpMin = beforeTime + expiresIn;
      const expectedExpMax = afterTime + expiresIn;
      expect(decoded?.exp).toBeGreaterThanOrEqual(expectedExpMin);
      expect(decoded?.exp).toBeLessThanOrEqual(expectedExpMax);
    });

    it('should fail verification with an expired token', async () => {
      // Arrange
      const documentId = 'doc-expired';
      const expiresIn = -3600; // -1 hour (expired)
      const mockSigningSecret = 'test-signing-secret';
      const mockServiceUrl = 'https://api.example.com';

      mockConfigService.getStorageConfig = jest.fn().mockReturnValue({
        signingSecret: mockSigningSecret,
      });
      mockConfigService.getServiceUrl = jest
        .fn()
        .mockReturnValue(mockServiceUrl);

      // Act
      const result = await service.getCustomSignedUrlForDocument(
        documentId,
        expiresIn,
      );

      // Assert
      expect(result).toBeDefined();

      // Extract token from URL path (format: ${baseUrl}/documents/${token})
      const url = new URL(result);
      const pathParts = url.pathname.split('/');
      const token = pathParts[pathParts.length - 1];
      expect(token).toBeDefined();
      expect(token).not.toBe('');

      // Verify token using jwt.verify - should fail due to expiration
      let verifyError: Error | null = null;

      try {
        jwt.verify(token, mockSigningSecret);
      } catch (error) {
        verifyError = error as Error;
      }

      // Ensure error occurred during verification
      expect(verifyError).not.toBeNull();
      expect(verifyError?.name).toBe('TokenExpiredError');
      expect(verifyError?.message).toContain('jwt expired');
    });
  });

  describe('getProviderSignedUrlForToken', () => {
    it('should generate a provider signed url with valid token', async () => {
      // Arrange
      const documentId = 'doc-789';
      const mockSigningSecret = 'test-signing-secret';
      const mockSignedUrl = 'https://s3.amazonaws.com/signed-url';
      const token = 'valid.jwt.token';

      mockConfigService.getStorageConfig = jest.fn().mockReturnValue({
        signingSecret: mockSigningSecret,
      });

      mockRepository.findOne.mockResolvedValueOnce({
        ...mockDocumentStorage,
        document: { id: documentId },
        fileUri: 's3://test-bucket/documents/2024/doc-789/file.pdf',
      });

      mockStorageProvider.getSignedUrl.mockResolvedValueOnce(mockSignedUrl);

      // Mock jwt.verify to return the payload
      jest.spyOn(jwt, 'verify').mockImplementation(((
        token,
        secret,
        callback: VerifyCallback,
      ) => {
        callback(null, { documentId });
      }) as any);

      // Act
      const result = await service.getProviderSignedUrlForDocumentToken(token);

      // Assert
      expect(result).toBe(mockSignedUrl);
      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: {
          deleted: false,
          document: {
            id: documentId,
          },
        },
      });
      expect(mockStorageProvider.getSignedUrl).toHaveBeenCalledWith({
        key: 'documents/2024/doc-789/file.pdf',
        bucket: 'test-bucket',
        expiresIn: 60 * 60 * 24 * 2, // 48 hours
      });
    });

    it('should handle different expiresIn values', async () => {
      // Arrange
      const documentId = 'doc-101';
      const expiresInSeconds = 7200; // 2 hours
      const mockSignedUrl = 'https://s3.amazonaws.com/signed-url-custom';

      mockRepository.findOne.mockResolvedValueOnce({
        ...mockDocumentStorage,
        document: { id: documentId },
        fileUri: 's3://test-bucket/documents/2024/doc-101/file.pdf',
      });

      mockStorageProvider.getSignedUrl.mockResolvedValueOnce(mockSignedUrl);

      // Act
      const result = await service.getProviderSignedUrlForDocument(
        documentId,
        expiresInSeconds,
      );

      // Assert
      expect(result).toBe(mockSignedUrl);
      expect(mockStorageProvider.getSignedUrl).toHaveBeenCalledWith({
        key: 'documents/2024/doc-101/file.pdf',
        bucket: 'test-bucket',
        expiresIn: expiresInSeconds,
      });
    });
  });

  describe('getProviderSignedUrlForDocumentToken', () => {
    it('should generate a provider signed url from the token', async () => {
      // Arrange
      const documentId = 'doc-202';
      const token = 'valid.jwt.token';
      const mockSigningSecret = 'test-signing-secret';
      const mockSignedUrl = 'https://s3.amazonaws.com/signed-url-from-token';

      mockConfigService.getStorageConfig = jest.fn().mockReturnValue({
        signingSecret: mockSigningSecret,
      });

      mockRepository.findOne.mockResolvedValueOnce({
        ...mockDocumentStorage,
        document: { id: documentId },
        fileUri: 's3://test-bucket/documents/2024/doc-202/file.pdf',
      });

      mockStorageProvider.getSignedUrl.mockResolvedValueOnce(mockSignedUrl);

      // Mock jwt.verify to return the payload
      jest.spyOn(jwt, 'verify').mockImplementation(((
        token,
        secret,
        callback: VerifyCallback,
      ) => {
        callback(null, { documentId });
      }) as any);

      // Act
      const result = await service.getProviderSignedUrlForDocumentToken(token);

      // Assert
      expect(result).toBe(mockSignedUrl);
      expect(mockConfigService.getStorageConfig).toHaveBeenCalledWith(
        'documents',
      );
      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: {
          deleted: false,
          document: {
            id: documentId,
          },
        },
      });
      expect(mockStorageProvider.getSignedUrl).toHaveBeenCalledWith({
        key: 'documents/2024/doc-202/file.pdf',
        bucket: 'test-bucket',
        expiresIn: 60 * 60 * 24 * 2, // 48 hours
      });
    });
  });
});
