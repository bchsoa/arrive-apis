import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { DocumentSignersService } from './document-signers.service';
import { DocumentSignerEntity } from './entities/document-signer.entity';
import {
  CreateDocumentSignerRequest,
  SignerRole,
} from '@hsoa/hsoa-api-documents';

describe('DocumentSignersService', () => {
  let service: DocumentSignersService;
  let mockRepository: {
    save: jest.Mock;
    find: jest.Mock;
    findOne: jest.Mock;
    remove: jest.Mock;
    update: jest.Mock;
    create: jest.Mock;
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
        DocumentSignersService,
        {
          provide: getRepositoryToken(DocumentSignerEntity),
          useValue: mockRepository,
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
      };

      const createdEntity = {
        ...request,
        isSigned: false,
        createdBy: 'system',
      };

      mockRepository.create.mockReturnValueOnce(createdEntity);
      mockRepository.save.mockResolvedValueOnce(mockDocumentSigner);

      // Act
      const result = await service.create(request);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('signer-1');
      expect(mockRepository.save).toHaveBeenCalled();
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      const savedEntity = mockRepository.save.mock.calls[0]?.[0];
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
      };

      const createdEntity = {
        ...request,
        isSigned: false,
        createdBy: 'system',
      };

      mockRepository.create.mockReturnValueOnce(createdEntity);
      mockRepository.save.mockResolvedValueOnce({
        ...mockDocumentSigner,
        createdBy: 'system',
      });

      // Act
      await service.create(request);

      // Assert
      expect(mockRepository.save).toHaveBeenCalled();
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      const savedEntity = mockRepository.save.mock.calls[0]?.[0];
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      expect(savedEntity?.createdBy).toBe('system');
    });
  });

  describe('findAll', () => {
    it('should return all document signers', async () => {
      // Arrange
      const signers = [
        mockDocumentSigner,
        { ...mockDocumentSigner, id: 'signer-2' },
      ];
      mockRepository.find.mockResolvedValueOnce(signers);

      // Act
      const result = await service.findAll();

      // Assert
      expect(result).toBeDefined();
      expect(result.documentSigners).toHaveLength(2);
      expect(mockRepository.find).toHaveBeenCalled();
    });

    it('should return empty array when no signers exist', async () => {
      // Arrange
      mockRepository.find.mockResolvedValueOnce([]);

      // Act
      const result = await service.findAll();

      // Assert
      expect(result.documentSigners).toHaveLength(0);
    });
  });

  describe('findOne', () => {
    it('should return a document signer by ID', async () => {
      // Arrange
      mockRepository.findOne.mockResolvedValueOnce(mockDocumentSigner);

      // Act
      const result = await service.findOne('signer-1');

      // Assert
      expect(result).toBeDefined();
      expect(result.documentSigner).toBeDefined();
      expect(result.documentSigner.id).toBe('signer-1');
      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'signer-1', deleted: false },
      });
    });

    it('should throw NotFoundException when signer does not exist', async () => {
      // Arrange
      mockRepository.findOne.mockResolvedValueOnce(null);

      // Act & Assert
      await expect(service.findOne('non-existent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('should soft delete a document signer', async () => {
      // Arrange
      mockRepository.update.mockResolvedValueOnce({ affected: 1, raw: [] });

      // Act
      await service.remove('signer-1');

      // Assert
      expect(mockRepository.update).toHaveBeenCalledWith('signer-1', {
        deleted: true,
        deletedAt: expect.any(Date) as Date,
      });
    });

    it('should silently succeed when signer to soft delete does not exist', async () => {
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
