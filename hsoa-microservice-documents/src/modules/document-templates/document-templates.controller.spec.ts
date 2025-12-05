import { Test, TestingModule } from '@nestjs/testing';
import { DocumentTemplatesController } from './document-templates.controller';
import { DocumentTemplatesService } from './document-templates.service';
import {
  CreateDocumentTemplateRequest,
  CreateDocumentTemplateResponse,
  GetDocumentTemplatesResponse,
  GetDocumentTemplateResponse,
  DocumentTypeCode,
  ProviderCode,
} from '@hsoa/hsoa-api-documents';

describe('DocumentTemplatesController', () => {
  let controller: DocumentTemplatesController;
  let service: DocumentTemplatesService;

  const mockCreateResponse: CreateDocumentTemplateResponse = {
    id: 'template-1',
  };

  const mockTemplateResponse = {
    id: 'template-1',
    templateCode: 'TEMPLATE_001',
    templateName: 'Standard Buyer Agreement',
    documentTypeCode: DocumentTypeCode.BUYER_AGENCY_AGREEMENT,
    templateProviderCode: ProviderCode.DOCUSIGN,
    templateFormat: 'PDF',
    templateVersion: 1.0,
    templateUrl: 'https://example.com/template.pdf',
    contentText: '<template>content</template>',
    variablesJson: '{}',
    enabled: true,
    deleted: false,
    deletedAt: undefined,
    createdBy: 'user-1',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockGetTemplatesResponse: GetDocumentTemplatesResponse = {
    documentTemplates: [mockTemplateResponse],
  };

  const mockGetTemplateResponse: GetDocumentTemplateResponse = {
    documentTemplate: mockTemplateResponse,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DocumentTemplatesController],
      providers: [
        {
          provide: DocumentTemplatesService,
          useValue: {
            create: jest.fn(),
            findAll: jest.fn(),
            findOne: jest.fn(),
            remove: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<DocumentTemplatesController>(
      DocumentTemplatesController,
    );
    service = module.get<DocumentTemplatesService>(DocumentTemplatesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a document template', async () => {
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
    it('should return all document templates', async () => {
      // Arrange
      const spy = jest
        .spyOn(service, 'findAll')
        .mockResolvedValueOnce(mockGetTemplatesResponse);

      // Act
      const result = await controller.findAll();

      // Assert
      expect(result).toEqual(mockGetTemplatesResponse);
      expect(result.documentTemplates).toHaveLength(1);
      expect(spy).toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should return a document template by ID', async () => {
      // Arrange
      jest.spyOn(service, 'findOne');
      const spy = jest
        .spyOn(service, 'findOne')
        .mockResolvedValueOnce(mockGetTemplateResponse);

      // Act
      const result = await controller.findOne('template-1');

      // Assert
      expect(result).toEqual(mockGetTemplateResponse);
      expect(result.documentTemplate.id).toBe('template-1');
      expect(spy).toHaveBeenCalledWith('template-1');
    });
  });

  describe('remove', () => {
    it('should delete a document template', async () => {
      // Arrange
      const spy = jest
        .spyOn(service, 'remove')
        .mockResolvedValueOnce(undefined);

      // Act
      await controller.remove('template-1');

      // Assert
      expect(spy).toHaveBeenCalledWith('template-1');
    });
  });
});
