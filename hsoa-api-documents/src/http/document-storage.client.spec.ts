import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { of } from 'rxjs';
import { DocumentStorageClient } from './document-storage.client';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { CreateDocumentStorageRequest } from '../api/document-storage/input/create.document-storage.request';
import { FileType } from '../api/document-storage/file-type.enum';
import { StorageProvider } from '../api/document-storage/storage-provider.enum';

describe('DocumentStorageClient', () => {
  let client: DocumentStorageClient;
  //let httpService: HttpService;
  //let configService: ConfigService;

  const mockConfigService = {
    getServiceUrl: jest.fn(() => 'http://localhost:3000'),
  };

  const mockHttpService = {
    post: jest.fn(),
    get: jest.fn(),
    delete: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DocumentStorageClient,
        {
          provide: HttpService,
          useValue: mockHttpService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    client = module.get<DocumentStorageClient>(DocumentStorageClient);
    //httpService = module.get<HttpService>(HttpService);
    //configService = module.get<ConfigService>(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create document storage and extract ID from Location header', async () => {
      // Arrange
      const request: CreateDocumentStorageRequest = {
        documentId: 'doc-1',
        fileName: 'file.pdf',
        fileSize: 102400,
        fileType: FileType.PDF,
        storageProviderCode: StorageProvider.AWS_S3,
        fileUrl: 's3://bucket/documents/file.pdf',
        checksum: 'abc123def456',
        versionNumber: 1,
        createdBy: 'system',
      };

      const mockResponse = {
        headers: {
          location:
            'http://localhost:3000/api/v1/documents/storage/storage-456',
        },
        data: {},
      };

      mockHttpService.post.mockReturnValueOnce(of(mockResponse));

      // Act
      const result = await client.create(request);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('storage-456');
      expect(mockHttpService.post).toHaveBeenCalledWith(
        'http://localhost:3000/api/v1/documents/storage',
        request,
      );
    });

    it('should throw error when Location header is missing', async () => {
      // Arrange
      const request: CreateDocumentStorageRequest = {
        documentId: 'doc-1',
        fileName: 'file.pdf',
        fileSize: 102400,
        fileType: FileType.PDF,
        storageProviderCode: StorageProvider.AWS_S3,
        fileUrl: 's3://bucket/documents/file.pdf',
        checksum: 'abc123def456',
        versionNumber: 1,
        createdBy: 'system',
      };

      const mockResponse = {
        headers: {},
        data: {},
      };

      mockHttpService.post.mockReturnValueOnce(of(mockResponse));

      // Act & Assert
      await expect(client.create(request)).rejects.toThrow(
        'Missing Location header in response',
      );
    });
  });

  describe('findAll', () => {
    it('should return all document storages', async () => {
      // Arrange
      const mockResponse = {
        data: {
          documentStorages: [
            { id: '1', fileSize: 102400 },
            { id: '2', fileSize: 204800 },
          ],
        },
      };

      mockHttpService.get.mockReturnValueOnce(of(mockResponse));

      // Act
      const result = await client.findAll();

      // Assert
      expect(result).toBeDefined();
      expect(result.documentStorages).toHaveLength(2);
      expect(mockHttpService.get).toHaveBeenCalledWith(
        'http://localhost:3000/api/v1/documents/storage',
      );
    });
  });

  describe('findOne', () => {
    it('should return document storage by ID', async () => {
      // Arrange
      const mockResponse = {
        data: {
          documentStorage: {
            id: 'storage-1',
            documentId: 'doc-1',
            filePath: 's3://bucket/documents/file.pdf',
            fileSize: 102400,
          },
        },
      };

      mockHttpService.get.mockReturnValueOnce(of(mockResponse));

      // Act
      const result = await client.findOne('storage-1');

      // Assert
      expect(result).toBeDefined();
      expect(result.documentStorage).toBeDefined();
      expect(mockHttpService.get).toHaveBeenCalledWith(
        'http://localhost:3000/api/v1/documents/storage/storage-1',
      );
    });
  });

  describe('remove', () => {
    it('should delete document storage', async () => {
      // Arrange
      mockHttpService.delete.mockReturnValueOnce(of({}));

      // Act
      await client.remove('storage-1');

      // Assert
      expect(mockHttpService.delete).toHaveBeenCalledWith(
        'http://localhost:3000/api/v1/documents/storage/storage-1',
      );
    });
  });
});
