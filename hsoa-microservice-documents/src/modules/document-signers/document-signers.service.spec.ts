import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { DocumentSignersService } from './document-signers.service';
import { DocumentSignerEntity } from './entities/document-signer.entity';
import { DocumentEntity } from '../documents/entities/document.entity';
import {
  CreateDocumentSignerRequest,
  SignerRole,
} from '@hsoa/hsoa-api-documents';
import { DocumentSignerConverter } from './converters/document-signer.converter';

describe('DocumentSignersService', () => {
  let service: DocumentSignersService;
  let mockSignerRepository: {
    save: jest.Mock;
    find: jest.Mock;
    findOne: jest.Mock;
    remove: jest.Mock;
    update: jest.Mock;
    create: jest.Mock;
  };
  let mockDocumentRepository: {
    findOne: jest.Mock;
  };

  const mockDocumentSigner = {
    id: 'signer-1',
    document: { id: 'doc-1' },
    partyId: 'party-1',
    signerRole: SignerRole.BUYER,
    signerOrder: 1,
    isSigned: false,
    signedAt: new Date(),
    deleted: false,
    deletedAt: undefined,
    createdBy: 'user-1',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockDocument = {
    id: 'doc-1',
    documentName: 'Test Document',
  };

  beforeEach(async () => {
    mockSignerRepository = {
      save: jest.fn(),
      find: jest.fn(),
      findOne: jest.fn(),
      remove: jest.fn(),
      update: jest.fn(),
      create: jest.fn(),
    };

    mockDocumentRepository = {
      findOne: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DocumentSignersService,
        {
          provide: getRepositoryToken(DocumentSignerEntity),
          useValue: mockSignerRepository,
        },
        {
          provide: getRepositoryToken(DocumentEntity),
          useValue: mockDocumentRepository,
        },
        {
          provide: DocumentSignerConverter,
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

    service = module.get<DocumentSignersService>(DocumentSignersService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a document signer with isSigned set to false', async () => {
      // Arrange
      const request: CreateDocumentSignerRequest = {
        documentId: 'doc-1',
        partyId: 'party-1',
        signerRole: SignerRole.BUYER,
        signerOrder: 1,
        createdBy: 'system',
        signerName: 'John Doe',
        signerEmail: 'john@example.com',
        signerPhone: '555-1234',
      };

      const createdEntity = {
        ...request,
        isSigned: false,
        createdBy: 'system',
      };

      mockDocumentRepository.findOne.mockResolvedValueOnce(mockDocument);
      mockSignerRepository.create.mockReturnValueOnce(createdEntity);
      mockSignerRepository.save.mockResolvedValueOnce(mockDocumentSigner);

      // Act
      const result = await service.create(request);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('signer-1');
      expect(mockDocumentRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'doc-1', deleted: false },
      });
      expect(mockSignerRepository.save).toHaveBeenCalled();
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      const savedEntity = mockSignerRepository.save.mock.calls[0]?.[0];
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      expect(savedEntity?.isSigned).toBe(false);
    });

    it('should use system as default createdBy if not provided', async () => {
      // Arrange
      const request: CreateDocumentSignerRequest = {
        documentId: 'doc-1',
        partyId: 'party-1',
        signerRole: SignerRole.BUYER,
        signerOrder: 1,
        createdBy: '',
        signerName: 'John Doe',
        signerEmail: 'john@example.com',
        signerPhone: '555-1234',
      };

      const createdEntity = {
        ...request,
        isSigned: false,
        createdBy: 'system',
      };

      mockDocumentRepository.findOne.mockResolvedValueOnce(mockDocument);
      mockSignerRepository.create.mockReturnValueOnce(createdEntity);
      mockSignerRepository.save.mockResolvedValueOnce({
        ...mockDocumentSigner,
        createdBy: 'system',
      });

      // Act
      await service.create(request);

      // Assert
      expect(mockSignerRepository.save).toHaveBeenCalled();
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      const savedEntity = mockSignerRepository.save.mock.calls[0]?.[0];
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      expect(savedEntity?.createdBy).toBe('system');
    });

    it('should throw NotFoundException when document does not exist', async () => {
      // Arrange
      const request: CreateDocumentSignerRequest = {
        documentId: 'non-existent',
        partyId: 'party-1',
        signerRole: SignerRole.BUYER,
        signerOrder: 1,
        createdBy: 'system',
        signerName: 'John Doe',
        signerEmail: 'john@example.com',
        signerPhone: '555-1234',
      };

      mockDocumentRepository.findOne.mockResolvedValueOnce(null);

      // Act & Assert
      await expect(service.create(request)).rejects.toThrow(NotFoundException);
      await expect(service.create(request)).rejects.toThrow(
        'Document with id non-existent not found',
      );
    });
  });

  describe('findAll', () => {
    it('should return all document signers', async () => {
      // Arrange
      const signers = [
        mockDocumentSigner,
        { ...mockDocumentSigner, id: 'signer-2' },
      ];
      mockSignerRepository.find.mockResolvedValueOnce(signers);

      // Act
      const result = await service.findAll();

      // Assert
      expect(result).toBeDefined();
      expect(result.documentSigners).toHaveLength(2);
      expect(mockSignerRepository.find).toHaveBeenCalled();
    });

    it('should return empty array when no signers exist', async () => {
      // Arrange
      mockSignerRepository.find.mockResolvedValueOnce([]);

      // Act
      const result = await service.findAll();

      // Assert
      expect(result.documentSigners).toHaveLength(0);
    });
  });

  describe('findOne', () => {
    it('should return a document signer by ID', async () => {
      // Arrange
      mockSignerRepository.findOne.mockResolvedValueOnce(mockDocumentSigner);

      // Act
      const result = await service.findOne('signer-1');

      // Assert
      expect(result).toBeDefined();
      expect(result.documentSigner).toBeDefined();
      expect(result.documentSigner.id).toBe('signer-1');
      expect(mockSignerRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'signer-1', deleted: false },
        relations: ['document'],
      });
    });

    it('should throw NotFoundException when signer does not exist', async () => {
      // Arrange
      mockSignerRepository.findOne.mockResolvedValueOnce(null);

      // Act & Assert
      await expect(service.findOne('non-existent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findByPartyId', () => {
    it('should return document signers for a party ID', async () => {
      const partyId = 'party-1';
      const signers = [
        mockDocumentSigner,
        { ...mockDocumentSigner, id: 'signer-2' },
      ];
      mockSignerRepository.find.mockResolvedValueOnce(signers);

      const result = await service.findByPartyId(partyId);

      expect(result).toBeDefined();
      expect(result.documentSigners).toHaveLength(2);
      expect(mockSignerRepository.find).toHaveBeenCalledWith({
        where: { partyId, deleted: false },
        relations: ['document'],
      });
    });

    it('should return empty array when no signers exist for party ID', async () => {
      const partyId = 'non-existent-party';
      mockSignerRepository.find.mockResolvedValueOnce([]);

      const result = await service.findByPartyId(partyId);
      expect(result.documentSigners).toHaveLength(0);
      expect(mockSignerRepository.find).toHaveBeenCalledWith({
        where: { partyId, deleted: false },
        relations: ['document'],
      });
    });
  });

  describe('remove', () => {
    it('should soft delete a document signer', async () => {
      // Arrange
      mockSignerRepository.update.mockResolvedValueOnce({
        affected: 1,
        raw: [],
      });

      // Act
      await service.remove('signer-1');

      // Assert
      expect(mockSignerRepository.update).toHaveBeenCalledWith('signer-1', {
        deleted: true,
        deletedAt: expect.any(Date) as Date,
      });
    });

    it('should silently succeed when signer to soft delete does not exist', async () => {
      // Arrange
      mockSignerRepository.update.mockResolvedValueOnce({
        affected: 0,
        raw: [],
      });

      // Act
      await service.remove('non-existent');

      // Assert
      expect(mockSignerRepository.update).toHaveBeenCalledWith('non-existent', {
        deleted: true,
        deletedAt: expect.any(Date) as Date,
      });
    });
  });
});
