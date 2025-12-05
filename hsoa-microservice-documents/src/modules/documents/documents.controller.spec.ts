import { Test, TestingModule } from '@nestjs/testing';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';
import {
  CreateDocumentRequest,
  CreateDocumentResponse,
  GetDocumentsResponse,
  GetDocumentResponse,
  UpdateDocumentRequest,
  BusinessType,
} from '@hsoa/hsoa-api-documents';

describe('DocumentsController', () => {
  let controller: DocumentsController;
  let service: DocumentsService;

  const mockCreateResponse: CreateDocumentResponse = {
    id: 'doc-1',
  };

  const mockDocumentResponse = {
    id: 'doc-1',
    documentName: 'Test Document',
    documentTemplateId: 'template-1',
    description: 'A test document',
    documentTypeId: 'type-1',
    businessType: BusinessType.BROKERAGE,
    businessTransactionId: 'trans-1',
    status: 'DRAFT',
    versionNumber: 1,
    hidden: false,
    deleted: false,
    createdBy: 'user-1',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockGetDocumentsResponse: GetDocumentsResponse = {
    documents: [mockDocumentResponse],
  };

  const mockGetDocumentResponse: GetDocumentResponse = {
    document: mockDocumentResponse,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DocumentsController],
      providers: [
        {
          provide: DocumentsService,
          useValue: {
            create: jest.fn(),
            findAll: jest.fn(),
            findOne: jest.fn(),
            update: jest.fn(),
            remove: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<DocumentsController>(DocumentsController);
    service = module.get<DocumentsService>(DocumentsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a document', async () => {
      // Arrange
      const request: CreateDocumentRequest = {
        documentName: 'Test Document',
        documentTypeId: 'type-1',
        documentTemplateId: 'template-1',
        businessType: BusinessType.BROKERAGE,
        businessTransactionId: 'trans-1',
        status: 'DRAFT',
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
    it('should return all documents', async () => {
      // Arrange
      const spy = jest
        .spyOn(service, 'findAll')
        .mockResolvedValueOnce(mockGetDocumentsResponse);

      // Act
      const result = await controller.findAll();

      // Assert
      expect(result).toEqual(mockGetDocumentsResponse);
      expect(result.documents).toHaveLength(1);
      expect(spy).toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should return a document by ID', async () => {
      // Arrange
      const spy = jest
        .spyOn(service, 'findOne')
        .mockResolvedValueOnce(mockGetDocumentResponse);

      // Act
      const result = await controller.findOne('doc-1');

      // Assert
      expect(result).toEqual(mockGetDocumentResponse);
      expect(result.document.id).toBe('doc-1');
      expect(spy).toHaveBeenCalledWith('doc-1');
    });
  });

  describe('update', () => {
    it('should update a document', async () => {
      // Arrange
      const request: UpdateDocumentRequest = {
        documentName: 'Updated Document',
        documentTypeCode: 'type-1',
        status: 'SENT',
      };

      const spy = jest
        .spyOn(service, 'update')
        .mockResolvedValueOnce(undefined);

      // Act
      await controller.update('doc-1', request);

      // Assert
      expect(spy).toHaveBeenCalledWith('doc-1', request);
    });
  });

  describe('remove', () => {
    it('should delete a document', async () => {
      // Arrange
      const spy = jest
        .spyOn(service, 'remove')
        .mockResolvedValueOnce(undefined);

      // Act
      await controller.remove('doc-1');

      // Assert
      expect(spy).toHaveBeenCalledWith('doc-1');
    });
  });
});
