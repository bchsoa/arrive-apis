import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { of } from 'rxjs';
import { DocumentSignerClient } from './document-signer.client';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { CreateDocumentSignerRequest } from '../api/document-signers/input/create.document-signer.request';
import { SignerRole } from '../api/document-signers/signer-role.enum';

describe('DocumentSignerClient', () => {
  let client: DocumentSignerClient;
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
        DocumentSignerClient,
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

    client = module.get<DocumentSignerClient>(DocumentSignerClient);
    //httpService = module.get<HttpService>(HttpService);
    //configService = module.get<ConfigService>(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a document signer and extract ID from Location header', async () => {
      // Arrange
      const request: CreateDocumentSignerRequest = {
        documentId: 'doc-1',
        partyId: 'party-1',
        signerRole: SignerRole.BUYER,
        signerOrder: 1,
        createdBy: 'system',
      };

      const mockResponse = {
        headers: {
          location: 'http://localhost:3000/api/v1/documents/signers/signer-123',
        },
        data: {},
      };

      mockHttpService.post.mockReturnValueOnce(of(mockResponse));

      // Act
      const result = await client.create(request);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('signer-123');
      expect(mockHttpService.post).toHaveBeenCalledWith(
        'http://localhost:3000/api/v1/documents/signers',
        request,
      );
    });

    it('should throw error when Location header is missing', async () => {
      // Arrange
      const request: CreateDocumentSignerRequest = {
        documentId: 'doc-1',
        partyId: 'party-1',
        signerRole: SignerRole.BUYER,
        signerOrder: 1,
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
    it('should return all document signers', async () => {
      // Arrange
      const mockResponse = {
        data: {
          documentSigners: [
            { id: '1', email: 'signer1@example.com' },
            { id: '2', email: 'signer2@example.com' },
          ],
        },
      };

      mockHttpService.get.mockReturnValueOnce(of(mockResponse));

      // Act
      const result = await client.findAll();

      // Assert
      expect(result).toBeDefined();
      expect(result.documentSigners).toHaveLength(2);
      expect(mockHttpService.get).toHaveBeenCalledWith(
        'http://localhost:3000/api/v1/documents/signers',
      );
    });
  });

  describe('findOne', () => {
    it('should return a document signer by ID', async () => {
      // Arrange
      const mockResponse = {
        data: {
          documentSigner: {
            id: 'signer-1',
            documentId: 'doc-1',
            email: 'signer@example.com',
          },
        },
      };

      mockHttpService.get.mockReturnValueOnce(of(mockResponse));

      // Act
      const result = await client.findOne('signer-1');

      // Assert
      expect(result).toBeDefined();
      expect(result.documentSigner).toBeDefined();
      expect(mockHttpService.get).toHaveBeenCalledWith(
        'http://localhost:3000/api/v1/documents/signers/signer-1',
      );
    });
  });

  describe('remove', () => {
    it('should delete a document signer', async () => {
      // Arrange
      mockHttpService.delete.mockReturnValueOnce(of({}));

      // Act
      await client.remove('signer-1');

      // Assert
      expect(mockHttpService.delete).toHaveBeenCalledWith(
        'http://localhost:3000/api/v1/documents/signers/signer-1',
      );
    });
  });
});
