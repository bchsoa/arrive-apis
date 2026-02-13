import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { DocumentTemplatesService } from './document-templates.service';
import { DocumentTemplateEntity } from './entities/document-template.entity';
import { DocumentTypeEntity } from '../document-types/entities/document-type.entity';
import {
  CreateDocumentTemplateRequest,
  DocumentTypeCode,
  ProviderCode,
} from '@hsoa/hsoa-api-documents';
import { DocumentTemplateConverter } from './converters/document-template.converter';

describe('DocumentTemplatesService', () => {
  let service: DocumentTemplatesService;
  let mockRepository: {
    save: jest.Mock;
    find: jest.Mock;
    findOne: jest.Mock;
    remove: jest.Mock;
    update: jest.Mock;
    create: jest.Mock;
  };
  let mockDocumentTypeRepository: {
    findOne: jest.Mock;
  };

  const mockDocumentTemplate = {
    id: 'template-1',
    documentTypeCode: 'BUYER_AGREEMENT',
    name: 'Standard Buyer Agreement',
    content: '<template>content</template>',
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
    mockDocumentTypeRepository = {
      findOne: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DocumentTemplatesService,
        {
          provide: getRepositoryToken(DocumentTemplateEntity),
          useValue: mockRepository,
        },
        {
          provide: getRepositoryToken(DocumentTypeEntity),
          useValue: mockDocumentTypeRepository,
        },
        {
          provide: DocumentTemplateConverter,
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

    service = module.get<DocumentTemplatesService>(DocumentTemplatesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a document template with provided data', async () => {
      // Arrange
      const request: CreateDocumentTemplateRequest = {
        templateCode: 'TEMPLATE_001',
        templateName: 'Standard Buyer Agreement',
        documentTypeCode: DocumentTypeCode.BUYER_AGENCY_AGREEMENT,
        templateProviderCode: ProviderCode.DOCUSIGN,
        templateFormat: 'PDF',
        templateVersion: 1.0,
        templateUrl: 'https://example.com/template.pdf',
        createdBy: 'system',
      };

      mockRepository.save.mockResolvedValueOnce(mockDocumentTemplate);

      // Act
      const result = await service.create(request);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('template-1');
      expect(mockRepository.save).toHaveBeenCalled();
    });

    it('should use system as default createdBy if not provided', async () => {
      // Arrange
      const request: CreateDocumentTemplateRequest = {
        templateCode: 'TEMPLATE_001',
        templateName: 'Standard Buyer Agreement',
        documentTypeCode: DocumentTypeCode.BUYER_AGENCY_AGREEMENT,
        templateProviderCode: ProviderCode.DOCUSIGN,
        templateFormat: 'PDF',
        templateVersion: 1.0,
        templateUrl: 'https://example.com/template.pdf',
        createdBy: '',
      };

      const createdEntity = {
        ...request,
        id: 'template-1',
        createdBy: 'system',
      };

      mockRepository.create.mockReturnValueOnce(createdEntity);
      mockRepository.save.mockResolvedValueOnce({
        ...mockDocumentTemplate,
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
    it('should return all document templates', async () => {
      // Arrange
      const templates = [
        mockDocumentTemplate,
        { ...mockDocumentTemplate, id: 'template-2' },
      ];
      mockRepository.find.mockResolvedValueOnce(templates);

      // Act
      const result = await service.findAll();

      // Assert
      expect(result).toBeDefined();
      expect(result.documentTemplates).toHaveLength(2);
      expect(mockRepository.find).toHaveBeenCalled();
    });

    it('should return empty array when no templates exist', async () => {
      // Arrange
      mockRepository.find.mockResolvedValueOnce([]);

      // Act
      const result = await service.findAll();

      // Assert
      expect(result.documentTemplates).toHaveLength(0);
    });
  });

  describe('findOne', () => {
    it('should return a document template by ID', async () => {
      // Arrange
      mockRepository.findOne.mockResolvedValueOnce(mockDocumentTemplate);

      // Act
      const result = await service.findOne('template-1');

      // Assert
      expect(result).toBeDefined();
      expect(result.documentTemplate).toBeDefined();
      expect(result.documentTemplate.id).toBe('template-1');
      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'template-1', deleted: false },
      });
    });

    it('should throw NotFoundException when template does not exist', async () => {
      // Arrange
      mockRepository.findOne.mockResolvedValueOnce(null);

      // Act & Assert
      await expect(service.findOne('non-existent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('should soft delete a document template', async () => {
      // Arrange
      mockRepository.update.mockResolvedValueOnce({ affected: 1, raw: [] });

      // Act
      await service.remove('template-1');

      // Assert
      expect(mockRepository.update).toHaveBeenCalledWith('template-1', {
        deleted: true,
        deletedAt: expect.any(Date) as Date,
      });
    });

    it('should silently succeed when template to soft delete does not exist', async () => {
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
