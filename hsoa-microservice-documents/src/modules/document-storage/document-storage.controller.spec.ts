import { Test, TestingModule } from '@nestjs/testing';
import { DocumentStorageController } from './document-storage.controller';
import { DocumentStorageService } from './document-storage.service';
import {
  CreateDocumentStorageRequest,
  CreateDocumentStorageResponse,
  GetDocumentStoragesResponse,
  GetDocumentStorageResponse,
  FileType,
  StorageProvider,
} from '@hsoa/hsoa-api-documents';

describe('DocumentStorageController', () => {
  let controller: DocumentStorageController;
  let service: DocumentStorageService;

  const mockCreateResponse: CreateDocumentStorageResponse = {
    id: 'storage-1',
  };

  const mockStorageResponse = {
    id: 'storage-1',
    documentId: 'doc-1',
    fileUrl: 's3://bucket/documents/file.pdf',
    fileSize: 102400,
    fileType: FileType.PDF,
    fileName: 'file.pdf',
    storageProviderCode: StorageProvider.AWS_S3,
    checksum: 'abc123def456',
    versionNumber: 1,
    enabled: true,
    deleted: false,
    fileChecksum: 'abc123def456',
    createdBy: 'user-1',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockGetStoragesResponse: GetDocumentStoragesResponse = {
    documentStorages: [mockStorageResponse],
  };

  const mockGetStorageResponse: GetDocumentStorageResponse = {
    documentStorage: mockStorageResponse,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DocumentStorageController],
      providers: [
        {
          provide: DocumentStorageService,
          useValue: {
            create: jest.fn(),
            findAll: jest.fn(),
            findOne: jest.fn(),
            remove: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<DocumentStorageController>(
      DocumentStorageController,
    );
    service = module.get<DocumentStorageService>(DocumentStorageService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create document storage', async () => {
      // Arrange
      const request: CreateDocumentStorageRequest = {
        documentId: 'doc-1',
        fileUrl: 's3://bucket/documents/file.pdf',
        fileSize: 102400,
        fileType: FileType.PDF,
        fileName: 'file.pdf',
        storageProviderCode: StorageProvider.AWS_S3,
        checksum: 'abc123def456',
        versionNumber: 1,
        createdBy: 'user-1',
      };

      const spy = jest
        .spyOn(service, 'create')
        .mockResolvedValueOnce(mockCreateResponse);

      // Act
      const result = await controller.create(request);

      // Assert
      expect(result).toEqual(mockCreateResponse);
      expect(spy).toHaveBeenCalledWith(request);
    });
  });

  describe('findAll', () => {
    it('should return all document storages', async () => {
      // Arrange
      const spy = jest
        .spyOn(service, 'findAll')
        .mockResolvedValueOnce(mockGetStoragesResponse);

      // Act
      const result = await controller.findAll();

      // Assert
      expect(result).toEqual(mockGetStoragesResponse);
      expect(result.documentStorages).toHaveLength(1);
      expect(spy).toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should return document storage by ID', async () => {
      // Arrange
      const spy = jest
        .spyOn(service, 'findOne')
        .mockResolvedValueOnce(mockGetStorageResponse);

      // Act
      const result = await controller.findOne('storage-1');

      // Assert
      expect(result).toEqual(mockGetStorageResponse);
      expect(result.documentStorage.id).toBe('storage-1');
      expect(spy).toHaveBeenCalledWith('storage-1');
    });
  });

  describe('remove', () => {
    it('should delete document storage', async () => {
      // Arrange
      const spy = jest
        .spyOn(service, 'remove')
        .mockResolvedValueOnce(undefined);

      // Act
      await controller.remove('storage-1');

      // Assert
      expect(spy).toHaveBeenCalledWith('storage-1');
    });
  });
});
