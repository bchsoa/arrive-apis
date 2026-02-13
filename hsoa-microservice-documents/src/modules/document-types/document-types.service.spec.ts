import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { DocumentTypesService } from './document-types.service';
import { DocumentTypeEntity } from './entities/document-type.entity';
import {
  BusinessType,
  CreateDocumentTypeRequest,
  UpdateDocumentTypeRequest,
} from '@hsoa/hsoa-api-documents';
import { DocumentTypeConverter } from './converters/document-type.converter';

describe('DocumentTypesService', () => {
  let service: DocumentTypesService;
  let mockRepository: {
    save: jest.Mock;
    find: jest.Mock;
    findOne: jest.Mock;
    remove: jest.Mock;
    update: jest.Mock;
    create: jest.Mock;
  };

  const mockDocumentType = {
    id: 'type-1',
    name: 'Buyer Agreement',
    description: 'Agreement between buyer and broker',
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
      update: jest.fn(),
      create: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DocumentTypesService,
        {
          provide: getRepositoryToken(DocumentTypeEntity),
          useValue: mockRepository,
        },
        {
          provide: DocumentTypeConverter,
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

    service = module.get<DocumentTypesService>(DocumentTypesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a document type with provided data', async () => {
      // Arrange
      const request: CreateDocumentTypeRequest = {
        documentTypeName: 'Buyer Agreement',
        documentTypeDescription: 'Agreement between buyer and broker',
        documentTypeCode: 'BUYER_AGREEMENT',
        businessType: BusinessType.BROKERAGE,
        createdBy: 'system',
      };

      mockRepository.save.mockResolvedValueOnce(mockDocumentType);

      // Act
      const result = await service.create(request);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('type-1');
      expect(mockRepository.save).toHaveBeenCalled();
    });

    it('should use system as default createdBy if not provided', async () => {
      // Arrange
      const request: CreateDocumentTypeRequest = {
        documentTypeName: 'Buyer Agreement',
        documentTypeDescription: 'Agreement between buyer and broker',
        documentTypeCode: 'BUYER_AGREEMENT',
        businessType: BusinessType.BROKERAGE,
        createdBy: '',
      };

      const createdEntity = {
        ...request,
        id: 'type-1',
        createdBy: 'system',
      };

      mockRepository.create.mockReturnValueOnce(createdEntity);
      mockRepository.save.mockResolvedValueOnce({
        ...mockDocumentType,
        createdBy: 'system',
      });

      // Act
      await service.create(request);

      // Assert
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      const savedEntity = mockRepository.save.mock.calls[0]?.[0];
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      expect(savedEntity?.createdBy).toBe('system');
    });
  });

  describe('findAll', () => {
    it('should return all document types', async () => {
      // Arrange
      const types = [mockDocumentType, { ...mockDocumentType, id: 'type-2' }];
      mockRepository.find.mockResolvedValueOnce(types);

      // Act
      const result = await service.findAll();

      // Assert
      expect(result).toBeDefined();
      expect(result.documentTypes).toHaveLength(2);
      expect(mockRepository.find).toHaveBeenCalled();
    });

    it('should return empty array when no types exist', async () => {
      // Arrange
      mockRepository.find.mockResolvedValueOnce([]);

      // Act
      const result = await service.findAll();

      // Assert
      expect(result.documentTypes).toHaveLength(0);
    });
  });

  describe('findOne', () => {
    it('should return a document type by ID', async () => {
      // Arrange
      mockRepository.findOne.mockResolvedValueOnce(mockDocumentType);

      // Act
      const result = await service.findOne('type-1');

      // Assert
      expect(result).toBeDefined();
      expect(result.documentType).toBeDefined();
      expect(result.documentType.id).toBe('type-1');
      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'type-1', deleted: false },
      });
    });

    it('should throw NotFoundException when type does not exist', async () => {
      // Arrange
      mockRepository.findOne.mockResolvedValueOnce(null);

      // Act & Assert
      await expect(service.findOne('non-existent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('should update a document type', async () => {
      // Arrange
      const request: UpdateDocumentTypeRequest = {
        documentTypeName: 'Buyer Agreement',
        documentTypeDescription: 'Agreement between buyer and broker',
        businessType: BusinessType.BROKERAGE,
      };

      mockRepository.findOne.mockResolvedValueOnce(mockDocumentType);
      mockRepository.save.mockResolvedValueOnce({
        ...mockDocumentType,
        ...request,
      });

      // Act
      await service.update('type-1', request);

      // Assert
      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'type-1', deleted: false },
      });
      expect(mockRepository.save).toHaveBeenCalled();
    });

    it('should throw NotFoundException when type to update does not exist', async () => {
      // Arrange
      const request: UpdateDocumentTypeRequest = {
        documentTypeName: 'Buyer Agreement',
        documentTypeDescription: 'Agreement between buyer and broker',
        businessType: BusinessType.BROKERAGE,
      };

      mockRepository.findOne.mockResolvedValueOnce(null);

      // Act & Assert
      await expect(service.update('non-existent', request)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('should soft delete a document type', async () => {
      // Arrange
      mockRepository.update.mockResolvedValueOnce({ affected: 1, raw: [] });

      // Act
      await service.remove('type-1');

      // Assert
      expect(mockRepository.update).toHaveBeenCalledWith('type-1', {
        deleted: true,
        deletedAt: expect.any(Date) as Date,
      });
    });

    it('should silently succeed when type to soft delete does not exist', async () => {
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
});
