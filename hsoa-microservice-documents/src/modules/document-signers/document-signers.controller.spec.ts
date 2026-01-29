import { Test, TestingModule } from '@nestjs/testing';
import { DocumentSignersController } from './document-signers.controller';
import { DocumentSignersService } from './document-signers.service';
import {
  CreateDocumentSignerRequest,
  CreateDocumentSignerResponse,
  GetDocumentSignersResponse,
  GetDocumentSignerResponse,
  SignerRole,
} from '@hsoa/hsoa-api-documents';

describe('DocumentSignersController', () => {
  let controller: DocumentSignersController;
  let service: DocumentSignersService;

  const mockCreateResponse: CreateDocumentSignerResponse = {
    id: 'signer-1',
  };

  const mockSignerResponse = {
    id: 'signer-1',
    documentId: 'doc-1',
    partyId: 'party-1',
    deleted: false,
    signerRole: SignerRole.BUYER,
    signerOrder: 1,
    signedAt: new Date(),
    isSigned: false,
    createdBy: 'user-1',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockGetSignersResponse: GetDocumentSignersResponse = {
    documentSigners: [mockSignerResponse],
  };

  const mockGetSignerResponse: GetDocumentSignerResponse = {
    documentSigner: mockSignerResponse,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DocumentSignersController],
      providers: [
        {
          provide: DocumentSignersService,
          useValue: {
            create: jest.fn(),
            findAll: jest.fn(),
            findOne: jest.fn(),
            findByPartyId: jest.fn(),
            remove: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<DocumentSignersController>(
      DocumentSignersController,
    );
    service = module.get<DocumentSignersService>(DocumentSignersService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a document signer', async () => {
      // Arrange
      const request: CreateDocumentSignerRequest = {
        documentId: 'doc-1',
        partyId: 'party-1',
        signerRole: SignerRole.BUYER,
        signerOrder: 1,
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
    it('should return all document signers', async () => {
      // Arrange
      const spy = jest
        .spyOn(service, 'findAll')
        .mockResolvedValueOnce(mockGetSignersResponse);

      // Act
      const result = await controller.findAll();

      // Assert
      expect(result).toEqual(mockGetSignersResponse);
      expect(result.documentSigners).toHaveLength(1);
      expect(spy).toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should return a document signer by ID', async () => {
      // Arrange
      jest.spyOn(service, 'findOne');
      const spy = jest
        .spyOn(service, 'findOne')
        .mockResolvedValueOnce(mockGetSignerResponse);

      // Act
      const result = await controller.findOne('signer-1');

      // Assert
      expect(result).toEqual(mockGetSignerResponse);
      expect(result.documentSigner.id).toBe('signer-1');
      expect(spy).toHaveBeenCalledWith('signer-1');
    });
  });

  describe('findByPartyId', () => {
    it('should return document signers for a party ID', async () => {
      const partyId = 'party-1';
      const spy = jest
        .spyOn(service, 'findByPartyId')
        .mockResolvedValueOnce(mockGetSignersResponse);

      const result = await controller.findByPartyId(partyId);

      expect(result).toEqual(mockGetSignersResponse);
      expect(result.documentSigners).toHaveLength(1);
      expect(spy).toHaveBeenCalledWith(partyId);
    });

    it('should return empty array when no signers exist for party', async () => {
      const partyId = 'non-existent-party';
      const emptyResponse: GetDocumentSignersResponse = { documentSigners: [] };
      const spy = jest
        .spyOn(service, 'findByPartyId')
        .mockResolvedValueOnce(emptyResponse);

      const result = await controller.findByPartyId(partyId);

      expect(result.documentSigners).toHaveLength(0);
      expect(spy).toHaveBeenCalledWith(partyId);
    });
  });

  describe('remove', () => {
    it('should delete a document signer', async () => {
      // Arrange
      const spy = jest
        .spyOn(service, 'remove')
        .mockResolvedValueOnce(undefined);

      // Act
      await controller.remove('signer-1');

      // Assert
      expect(spy).toHaveBeenCalledWith('signer-1');
    });
  });
});
