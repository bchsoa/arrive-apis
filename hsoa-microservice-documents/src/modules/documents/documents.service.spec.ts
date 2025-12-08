import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { DocumentsService } from './documents.service';
import { DocumentEntity } from './entities/document.entity';
import {
  BusinessType,
  CreateDocumentRequest,
  UpdateDocumentRequest,
} from '@hsoa/hsoa-api-documents';

describe('DocumentsService', () => {
  let service: DocumentsService;
  let mockRepository: {
    save: jest.Mock;
    find: jest.Mock;
    findOne: jest.Mock;
    remove: jest.Mock;
    create: jest.Mock;
  };

  const mockDocument = {
    id: 'doc-1',
    name: 'Test Document',
    description: 'A test document',
    documentTypeId: 'type-1',
    createdBy: 'user-1',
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
        DocumentsService,
        {
          provide: getRepositoryToken(DocumentEntity),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<DocumentsService>(DocumentsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a document with provided data', async () => {
      // Arrange
      const request: CreateDocumentRequest = {
        documentName: 'Test Document',
        documentTypeId: 'type-1',
        documentTemplateId: 'template-1',
        businessType: BusinessType.BROKERAGE,
        businessTransactionId: 'transaction-1',
        status: 'DRAFT',
        documentPages: 5,
        docDataJson: '{}',
        versionNumber: 1,
        hidden: false,
        createdBy: 'user-1',
      };

      mockRepository.save.mockResolvedValueOnce(mockDocument);

      // Act
      const result = await service.create(request);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('doc-1');
      expect(mockRepository.save).toHaveBeenCalled();
    });

    it('should use system as default createdBy if not provided', async () => {
      // Arrange
      const request: CreateDocumentRequest = {
        documentName: 'Test Document',
        documentTypeId: 'type-1',
        documentTemplateId: 'template-1',
        businessType: BusinessType.BROKERAGE,
        businessTransactionId: 'transaction-1',
        status: 'DRAFT',
        documentPages: 5,
        docDataJson: '{}',
        versionNumber: 1,
        hidden: false,
        createdBy: '',
      };

      const createdEntity = {
        ...request,
        versionNumber: 1,
        hidden: false,
        createdBy: 'system',
      };

      mockRepository.create.mockReturnValueOnce(createdEntity);
      mockRepository.save.mockResolvedValueOnce({
        ...mockDocument,
        createdBy: 'system',
      });

      // Act
      await service.create(request);

      // Assert
      expect(mockRepository.save).toHaveBeenCalled();
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      const savedEntity = mockRepository.save.mock.calls[0][0];
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      expect(savedEntity.createdBy).toBe('system');
    });
  });

  describe('findAll', () => {
    it('should return all documents', async () => {
      // Arrange
      const documents = [mockDocument, { ...mockDocument, id: 'doc-2' }];
      mockRepository.find.mockResolvedValueOnce(documents);

      // Act
      const result = await service.findAll();

      // Assert
      expect(result).toBeDefined();
      expect(result.documents).toHaveLength(2);
      expect(mockRepository.find).toHaveBeenCalled();
    });

    it('should return empty array when no documents exist', async () => {
      // Arrange
      mockRepository.find.mockResolvedValueOnce([]);

      // Act
      const result = await service.findAll();

      // Assert
      expect(result.documents).toHaveLength(0);
    });
  });

  describe('findOne', () => {
    it('should return a document by ID', async () => {
      // Arrange
      mockRepository.findOne.mockResolvedValueOnce(mockDocument);

      // Act
      const result = await service.findOne('doc-1');

      // Assert
      expect(result).toBeDefined();
      expect(result.document).toBeDefined();
      expect(result.document.id).toBe('doc-1');
      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'doc-1' },
      });
    });

    it('should throw NotFoundException when document does not exist', async () => {
      // Arrange
      mockRepository.findOne.mockResolvedValueOnce(null);

      // Act & Assert
      await expect(service.findOne('non-existent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('should update a document', async () => {
      // Arrange
      const request: UpdateDocumentRequest = {
        documentName: 'Updated Document',
        documentTypeCode: 'type-1',
        status: 'SENT',
        documentPages: 10,
        docDataJson: '{}',
        versionNumber: 2,
        hidden: false,
      };

      mockRepository.findOne.mockResolvedValueOnce(mockDocument);
      mockRepository.save.mockResolvedValueOnce({
        ...mockDocument,
        ...request,
      });

      // Act
      await service.update('doc-1', request);

      // Assert
      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'doc-1' },
      });
      expect(mockRepository.save).toHaveBeenCalled();
    });

    it('should throw NotFoundException when document to update does not exist', async () => {
      // Arrange
      const request: UpdateDocumentRequest = {
        documentName: 'Updated Document',
        documentTypeCode: 'type-1',
        status: 'SENT',
      };

      mockRepository.findOne.mockResolvedValueOnce(null);

      // Act & Assert
      await expect(service.update('non-existent', request)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('should delete a document', async () => {
      // Arrange
      mockRepository.findOne.mockResolvedValueOnce(mockDocument);
      mockRepository.remove.mockResolvedValueOnce({});

      // Act
      await service.remove('doc-1');

      // Assert
      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'doc-1' },
      });
      expect(mockRepository.remove).toHaveBeenCalledWith(mockDocument);
    });

    it('should throw NotFoundException when document to delete does not exist', async () => {
      // Arrange
      mockRepository.findOne.mockResolvedValueOnce(null);

      // Act & Assert
      await expect(service.remove('non-existent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
