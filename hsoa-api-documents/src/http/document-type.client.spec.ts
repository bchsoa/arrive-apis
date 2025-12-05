import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { of } from 'rxjs';
import { DocumentTypeClient } from './document-type.client';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { CreateDocumentTypeRequest } from '../api/document-types/input/create.document-type.request';
import { UpdateDocumentTypeRequest } from '../api/document-types/input/update.document-type.request';
import { BusinessType } from '../api/business-type.enum';

describe('DocumentTypeClient', () => {
  let client: DocumentTypeClient;
  //let httpService: HttpService;
  //let configService: ConfigService;

  const mockConfigService = {
    getServiceUrl: jest.fn(() => 'http://localhost:3000'),
  };

  const mockHttpService = {
    post: jest.fn(),
    get: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DocumentTypeClient,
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

    client = module.get<DocumentTypeClient>(DocumentTypeClient);
    //httpService = module.get<HttpService>(HttpService);
    //configService = module.get<ConfigService>(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a document type and extract ID from Location header', async () => {
      // Arrange
      const request: CreateDocumentTypeRequest = {
        documentTypeName: 'Buyer Agreement',
        documentTypeDescription: 'Agreement between buyer and broker',
        documentTypeCode: 'BUYER_AGREEMENT',
        businessType: BusinessType.BROKERAGE,
        createdBy: 'system',
      };

      const mockResponse = {
        headers: {
          location: 'http://localhost:3000/api/v1/documents/types/type-789',
        },
        data: {},
      };

      mockHttpService.post.mockReturnValueOnce(of(mockResponse));

      // Act
      const result = await client.create(request);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('type-789');
      expect(mockHttpService.post).toHaveBeenCalledWith(
        'http://localhost:3000/api/v1/documents/types',
        request,
      );
    });

    it('should throw error when Location header is missing', async () => {
      // Arrange
      const request: CreateDocumentTypeRequest = {
        documentTypeName: 'Buyer Agreement',
        documentTypeDescription: 'Agreement between buyer and broker',
        documentTypeCode: 'BUYER_AGREEMENT',
        businessType: BusinessType.BROKERAGE,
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
    it('should return all document types', async () => {
      // Arrange
      const mockResponse = {
        data: {
          documentTypes: [
            { id: '1', name: 'Buyer Agreement' },
            { id: '2', name: 'Seller Agreement' },
          ],
        },
      };

      mockHttpService.get.mockReturnValueOnce(of(mockResponse));

      // Act
      const result = await client.findAll();

      // Assert
      expect(result).toBeDefined();
      expect(result.documentTypes).toHaveLength(2);
      expect(mockHttpService.get).toHaveBeenCalledWith(
        'http://localhost:3000/api/v1/documents/types',
      );
    });
  });

  describe('findOne', () => {
    it('should return a document type by ID', async () => {
      // Arrange
      const mockResponse = {
        data: {
          documentType: {
            id: 'type-1',
            name: 'Buyer Agreement',
            description: 'Agreement between buyer and broker',
          },
        },
      };

      mockHttpService.get.mockReturnValueOnce(of(mockResponse));

      // Act
      const result = await client.findOne('type-1');

      // Assert
      expect(result).toBeDefined();
      expect(result.documentType).toBeDefined();
      expect(mockHttpService.get).toHaveBeenCalledWith(
        'http://localhost:3000/api/v1/documents/types/type-1',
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

      mockHttpService.patch.mockReturnValueOnce(of({}));

      // Act
      await client.update('type-1', request);

      // Assert
      expect(mockHttpService.patch).toHaveBeenCalledWith(
        'http://localhost:3000/api/v1/documents/types/type-1',
        request,
      );
    });
  });

  describe('remove', () => {
    it('should delete a document type', async () => {
      // Arrange
      mockHttpService.delete.mockReturnValueOnce(of({}));

      // Act
      await client.remove('type-1');

      // Assert
      expect(mockHttpService.delete).toHaveBeenCalledWith(
        'http://localhost:3000/api/v1/documents/types/type-1',
      );
    });
  });
});
