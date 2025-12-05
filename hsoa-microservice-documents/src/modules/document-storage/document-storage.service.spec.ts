import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { DocumentStorageService } from './document-storage.service';
import { DocumentStorageEntity } from './entities/document-storage.entity';
import {
  CreateDocumentStorageRequest,
  FileType,
  StorageProvider,
} from '@hsoa/hsoa-api-documents';

describe('DocumentStorageService', () => {
  let service: DocumentStorageService;
  let mockRepository: {
    save: jest.Mock;
    find: jest.Mock;
    findOne: jest.Mock;
    remove: jest.Mock;
    create: jest.Mock;
  };

  const mockDocumentStorage = {
    id: 'storage-1',
    document: { id: 'doc-1' },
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
    createdBy: 'system',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    mockRepository = {
      save: jest.fn(),
      find: jest.fn(),
      findOne: jest.fn(),
      remove: jest.fn(),
      create: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DocumentStorageService,
        {
          provide: getRepositoryToken(DocumentStorageEntity),
          useValue: mockRepository,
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
        storageProviderCode: StorageProvider.AWS_S3,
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
        storageProviderCode: StorageProvider.AWS_S3,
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
        where: { id: 'storage-1' },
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
    it('should delete document storage', async () => {
      // Arrange
      mockRepository.findOne.mockResolvedValueOnce(mockDocumentStorage);
      mockRepository.remove.mockResolvedValueOnce({});

      // Act
      await service.remove('storage-1');

      // Assert
      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'storage-1' },
      });
      expect(mockRepository.remove).toHaveBeenCalledWith(mockDocumentStorage);
    });

    it('should throw NotFoundException when storage to delete does not exist', async () => {
      // Arrange
      mockRepository.findOne.mockResolvedValueOnce(null);

      // Act & Assert
      await expect(service.remove('non-existent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
