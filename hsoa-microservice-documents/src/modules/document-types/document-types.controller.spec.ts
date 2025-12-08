import { Test, TestingModule } from '@nestjs/testing';
import { DocumentTypesController } from './document-types.controller';
import { DocumentTypesService } from './document-types.service';
import {
  CreateDocumentTypeRequest,
  CreateDocumentTypeResponse,
  GetDocumentTypesResponse,
  GetDocumentTypeResponse,
  UpdateDocumentTypeRequest,
  BusinessType,
} from '@hsoa/hsoa-api-documents';

describe('DocumentTypesController', () => {
  let controller: DocumentTypesController;
  let service: DocumentTypesService;

  const mockCreateResponse: CreateDocumentTypeResponse = {
    id: 'type-1',
  };

  const mockTypeResponse = {
    id: 'type-1',
    documentTypeName: 'Buyer Agreement',
    documentTypeDescription: 'Agreement between buyer and broker',
    documentTypeCode: 'BUYER_AGREEMENT',
    businessType: BusinessType.BROKERAGE,
    multipleAllowed: false,
    clientVisible: true,
    eSignEnabled: true,
    enabled: true,
    deleted: false,
    createdBy: 'user-1',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockGetTypesResponse: GetDocumentTypesResponse = {
    documentTypes: [mockTypeResponse],
  };

  const mockGetTypeResponse: GetDocumentTypeResponse = {
    documentType: mockTypeResponse,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DocumentTypesController],
      providers: [
        {
          provide: DocumentTypesService,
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

    controller = module.get<DocumentTypesController>(DocumentTypesController);
    service = module.get<DocumentTypesService>(DocumentTypesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a document type', async () => {
      // Arrange
      const request: CreateDocumentTypeRequest = {
        documentTypeName: 'Buyer Agreement',
        documentTypeDescription: 'Agreement between buyer and broker',
        documentTypeCode: 'BUYER_AGREEMENT',
        businessType: BusinessType.BROKERAGE,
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
    it('should return all document types', async () => {
      // Arrange
      const spy = jest
        .spyOn(service, 'findAll')
        .mockResolvedValueOnce(mockGetTypesResponse);

      // Act
      const result = await controller.findAll();

      // Assert
      expect(result).toEqual(mockGetTypesResponse);
      expect(result.documentTypes).toHaveLength(1);
      expect(spy).toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should return a document type by ID', async () => {
      // Arrange
      const spy = jest
        .spyOn(service, 'findOne')
        .mockResolvedValueOnce(mockGetTypeResponse);

      // Act
      const result = await controller.findOne('type-1');

      // Assert
      expect(result).toEqual(mockGetTypeResponse);
      expect(result.documentType.id).toBe('type-1');
      expect(spy).toHaveBeenCalledWith('type-1');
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

      const spy = jest
        .spyOn(service, 'update')
        .mockResolvedValueOnce(undefined);

      // Act
      await controller.update('type-1', request);

      // Assert
      expect(spy).toHaveBeenCalledWith('type-1', request);
    });
  });

  describe('remove', () => {
    it('should delete a document type', async () => {
      // Arrange
      const spy = jest
        .spyOn(service, 'remove')
        .mockResolvedValueOnce(undefined);

      // Act
      await controller.remove('type-1');

      // Assert
      expect(spy).toHaveBeenCalledWith('type-1');
    });
  });
});
