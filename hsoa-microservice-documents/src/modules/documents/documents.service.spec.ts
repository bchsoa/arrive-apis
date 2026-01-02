/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { DocumentsService } from './documents.service';
import { DocumentEntity } from './entities/document.entity';
import {
  BusinessType,
  CreateDocumentRequest,
  UpdateDocumentRequest,
  DocumentStatus,
  ProviderCode,
} from '@hsoa/hsoa-api-documents';
import { DocumentTypesService } from '../document-types/document-types.service';
import { DocumentTemplatesService } from '../document-templates/document-templates.service';
import { BrokerageTransactionClient } from '@hsoa/hsoa-api-brokerage';
import { EsignDocumentsService } from '../esign-documents/esign-documents.service';
import { DocumentStorageService } from '../document-storage/document-storage.service';
import { TransactionStatus } from '@hsoa/hsoa-api-brokerage';
import { LoggerFactory, LoggerService } from '@hsoa/hsoa-library-logging';

describe('DocumentsService', () => {
  let service: DocumentsService;
  let mockDocumentRepository: any;
  let mockDocumentTypeService: any;
  let mockDocumentTemplateService: any;
  let mockTransactionClient: any;
  let mockEsignDocumentsService: any;
  let mockDocumentStorageService: any;
  let mockDataSource: any;

  const mockDocumentType = {
    id: 'type-1',
    documentType: 'Agreement',
  };

  const mockDocumentTemplate = {
    id: 'template-1',
    documentTemplate: 'Buyer Agency Agreement',
    templateProviderCode: ProviderCode.DOCUSIGN,
  };

  const mockDocument = {
    id: 'doc-1',
    documentName: 'Test Document',
    documentType: mockDocumentType,
    documentTemplate: mockDocumentTemplate,
    businessType: BusinessType.BROKERAGE,
    businessTransactionId: 'transaction-1',
    status: 'DRAFT',
    documentPages: 5,
    docDataJson: { envelopeId: 'env-123', agreementId: 'agr-123' },
    versionNumber: 1,
    hidden: false,
    createdBy: 'user-1',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    // Mock repository
    mockDocumentRepository = {
      save: jest.fn(),
      find: jest.fn(),
      findOne: jest.fn(),
      remove: jest.fn(),
      update: jest.fn(),
      create: jest.fn(),
      createQueryBuilder: jest.fn(),
    };

    // Mock DocumentTypesService
    mockDocumentTypeService = {
      findOne: jest.fn(),
    };

    // Mock DocumentTemplatesService
    mockDocumentTemplateService = {
      findOne: jest.fn(),
    };

    // Mock BrokerageTransactionClient
    mockTransactionClient = {
      findOne: jest.fn(),
      update: jest.fn(),
    };

    // Mock EsignDocumentsService
    mockEsignDocumentsService = {
      create: jest.fn(),
    };

    // Mock DocumentStorageService
    mockDocumentStorageService = {
      findAll: jest.fn(),
      getDocument: jest.fn(),
      uploadDocumentToS3: jest.fn(),
    };

    // Mock DataSource with QueryRunner
    const mockQueryRunner = {
      connect: jest.fn(),
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
      release: jest.fn(),
      manager: {
        getRepository: jest.fn().mockReturnValue({
          create: jest.fn().mockReturnValue({}),
        }),
        save: jest.fn(),
        update: jest.fn(),
      },
    };

    mockDataSource = {
      createQueryRunner: jest.fn().mockReturnValue(mockQueryRunner),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DocumentsService,
        {
          provide: 'LOGGER',
          useValue: LoggerFactory('test-documents-service', 'debug'),
        },
        LoggerService,
        {
          provide: getRepositoryToken(DocumentEntity),
          useValue: mockDocumentRepository,
        },
        {
          provide: DocumentTypesService,
          useValue: mockDocumentTypeService,
        },
        {
          provide: DocumentTemplatesService,
          useValue: mockDocumentTemplateService,
        },
        {
          provide: BrokerageTransactionClient,
          useValue: mockTransactionClient,
        },
        {
          provide: EsignDocumentsService,
          useValue: mockEsignDocumentsService,
        },
        {
          provide: DocumentStorageService,
          useValue: mockDocumentStorageService,
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
      ],
    }).compile();

    service = module.get<DocumentsService>(DocumentsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a document with provided data', async () => {
      // Arrange
      const request: CreateDocumentRequest = {
        documentName: 'Test Document',
        documentTypeId: 'type-1',
        documentTemplateId: 'template-1',
        businessType: BusinessType.BROKERAGE,
        businessTransactionId: 'transaction-1',
        status: 'DRAFT',
        documentPages: 5,
        docDataJson: '{"envelopeId":"env-123","agreementId":"agr-123"}',
        versionNumber: 1,
        hidden: false,
        createdBy: 'user-1',
      };

      mockDocumentTypeService.findOne.mockResolvedValueOnce(mockDocumentType);
      mockDocumentTemplateService.findOne.mockResolvedValueOnce(
        mockDocumentTemplate,
      );
      mockDocumentRepository.create.mockReturnValueOnce(mockDocument);
      mockDocumentRepository.save.mockResolvedValueOnce(mockDocument);

      // Act
      const result = await service.create(request);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('doc-1');
      expect(mockDocumentRepository.save).toHaveBeenCalled();
    });

    it('should throw NotFoundException if document type not found', async () => {
      // Arrange
      const request: CreateDocumentRequest = {
        documentName: 'Test Document',
        documentTypeId: 'invalid-type',
        documentTemplateId: 'template-1',
        businessType: BusinessType.BROKERAGE,
        businessTransactionId: 'transaction-1',
        status: 'DRAFT',
        createdBy: 'user-1',
      };

      mockDocumentTypeService.findOne.mockResolvedValueOnce(null);

      // Act & Assert
      await expect(service.create(request)).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException if document template not found', async () => {
      // Arrange
      const request: CreateDocumentRequest = {
        documentName: 'Test Document',
        documentTypeId: 'type-1',
        documentTemplateId: 'invalid-template',
        businessType: BusinessType.BROKERAGE,
        businessTransactionId: 'transaction-1',
        status: 'DRAFT',
        createdBy: 'user-1',
      };

      mockDocumentTypeService.findOne.mockResolvedValueOnce(mockDocumentType);
      mockDocumentTemplateService.findOne.mockResolvedValueOnce(null);

      // Act & Assert
      await expect(service.create(request)).rejects.toThrow(NotFoundException);
    });

    it('should use system as default createdBy if not provided', async () => {
      // Arrange
      const request: CreateDocumentRequest = {
        documentName: 'Test Document',
        documentTypeId: 'type-1',
        documentTemplateId: 'template-1',
        businessType: BusinessType.BROKERAGE,
        businessTransactionId: 'transaction-1',
        status: 'DRAFT',
        createdBy: '',
      };

      const createdEntity = {
        ...request,
        documentType: mockDocumentType,
        documentTemplate: mockDocumentTemplate,
        versionNumber: 1,
        hidden: false,
        createdBy: 'system',
      };

      mockDocumentTypeService.findOne.mockResolvedValueOnce(mockDocumentType);
      mockDocumentTemplateService.findOne.mockResolvedValueOnce(
        mockDocumentTemplate,
      );
      mockDocumentRepository.create.mockReturnValueOnce(createdEntity);
      mockDocumentRepository.save.mockResolvedValueOnce({
        ...mockDocument,
        createdBy: 'system',
      });

      // Act
      await service.create(request);

      // Assert
      expect(mockDocumentRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          createdBy: 'system',
        }),
      );
    });
  });

  describe('findAll', () => {
    it('should return all documents', async () => {
      // Arrange
      const documents = [mockDocument, { ...mockDocument, id: 'doc-2' }];
      mockDocumentRepository.find.mockResolvedValueOnce(documents);

      // Act
      const result = await service.findAll();

      // Assert
      expect(result).toBeDefined();
      expect(result.documents).toHaveLength(2);
      expect(mockDocumentRepository.find).toHaveBeenCalled();
    });

    it('should return empty array when no documents exist', async () => {
      // Arrange
      mockDocumentRepository.find.mockResolvedValueOnce([]);

      // Act
      const result = await service.findAll();

      // Assert
      expect(result.documents).toHaveLength(0);
    });
  });

  describe('findOne', () => {
    it('should return a document by ID', async () => {
      // Arrange
      mockDocumentRepository.findOne.mockResolvedValueOnce(mockDocument);

      // Act
      const result = await service.findOne('doc-1');

      // Assert
      expect(result).toBeDefined();
      expect(result.document).toBeDefined();
      expect(result.document.id).toBe('doc-1');
      expect(mockDocumentRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'doc-1', deleted: false },
      });
    });

    it('should throw NotFoundException when document does not exist', async () => {
      // Arrange
      mockDocumentRepository.findOne.mockResolvedValueOnce(null);

      // Act & Assert
      await expect(service.findOne('non-existent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('should update a document', async () => {
      const request: UpdateDocumentRequest = {
        documentName: 'Updated Document',
        documentTypeCode: 'type-1',
        status: 'SENT',
        documentPages: 10,
        versionNumber: 2,
        hidden: false,
      };

      mockDocumentRepository.findOne.mockResolvedValueOnce(mockDocument);
      mockDocumentRepository.save.mockResolvedValueOnce({
        ...mockDocument,
        ...request,
      });

      // Act
      await service.update('doc-1', request);

      // Assert
      expect(mockDocumentRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'doc-1', deleted: false },
      });
      expect(mockDocumentRepository.save).toHaveBeenCalled();
    });

    it('should throw NotFoundException when document to update does not exist', async () => {
      // Arrange
      const request: UpdateDocumentRequest = {
        documentName: 'Updated Document',
        documentTypeCode: 'type-1',
        status: 'SENT',
      };

      mockDocumentRepository.findOne.mockResolvedValueOnce(null);

      // Act & Assert
      await expect(service.update('non-existent', request)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('should soft delete a document', async () => {
      // Arrange
      mockDocumentRepository.update.mockResolvedValueOnce({
        affected: 1,
        raw: [],
      });

      // Act
      await service.remove('doc-1');

      // Assert
      expect(mockDocumentRepository.update).toHaveBeenCalledWith('doc-1', {
        deleted: true,
        deletedAt: expect.any(Date),
      });
    });

    it('should silently succeed when document to soft delete does not exist', async () => {
      // Arrange
      mockDocumentRepository.update.mockResolvedValueOnce({
        affected: 0,
        raw: [],
      });

      // Act
      await service.remove('non-existent');

      // Assert
      expect(mockDocumentRepository.update).toHaveBeenCalledWith(
        'non-existent',
        {
          deleted: true,
          deletedAt: expect.any(Date),
        },
      );
    });
  });

  describe('completeDocument', () => {
    const envelopeId = 'env-123';
    const mockTransaction = {
      transaction: {
        id: 'trans-1',
        status: TransactionStatus.PENDING,
      },
    };
    const mockDownloadResponse = {
      content: Buffer.from('pdf content'),
      fileName: 'document.pdf',
      fileSize: 1024,
      contentType: 'application/pdf',
    };
    const mockUploadResponse = {
      key: 'documents/2025/doc-1/env-123/document.pdf',
      bucket: 'test-bucket',
      s3Uri: 's3://test-bucket/documents/2025/doc-1/env-123/document.pdf',
      url: 'https://signed-url.com',
      size: 1024,
      contentType: 'application/pdf',
      uploadedAt: new Date().toISOString(),
      etag: 'etag-123',
    };

    let mockQueryBuilder: any;

    beforeEach(() => {
      mockQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn(),
      };
      mockDocumentRepository.createQueryBuilder.mockReturnValue(
        mockQueryBuilder,
      );
    });

    it('should complete a document successfully', async () => {
      // Arrange
      mockQueryBuilder.getOne.mockResolvedValueOnce(mockDocument);
      mockTransactionClient.findOne.mockResolvedValueOnce(mockTransaction);
      mockTransactionClient.update.mockResolvedValueOnce({});
      mockDocumentStorageService.getDocument.mockResolvedValueOnce(
        mockDownloadResponse,
      );
      mockDocumentStorageService.uploadDocumentToS3.mockResolvedValueOnce(
        mockUploadResponse,
      );

      const mockQueryRunner = mockDataSource.createQueryRunner();

      // Act
      await service.completeDocument(envelopeId);

      // Assert
      expect(mockQueryBuilder.where).toHaveBeenCalledWith(
        "document.doc_data_json->>'envelopeId' = :envelopeId",
        { envelopeId },
      );
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'document.status != :completeStatus',
        { completeStatus: DocumentStatus.COMPLETE },
      );
      expect(mockTransactionClient.findOne).toHaveBeenCalledWith(
        'transaction-1',
      );
      expect(mockTransactionClient.update).toHaveBeenCalledWith('trans-1', {
        status: TransactionStatus.CLOSED,
      });
      expect(mockDocumentStorageService.getDocument).toHaveBeenCalledWith({
        documentId: 'doc-1',
        envelopeId,
      });
      expect(mockDocumentStorageService.uploadDocumentToS3).toHaveBeenCalled();
      expect(mockQueryRunner.connect).toHaveBeenCalled();
      expect(mockQueryRunner.startTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.manager.save).toHaveBeenCalled();
      expect(mockQueryRunner.manager.update).toHaveBeenCalledWith(
        DocumentEntity,
        { id: 'doc-1' },
        { status: DocumentStatus.COMPLETE },
      );
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();
    });

    it('should throw NotFoundException when document not found or already complete', async () => {
      // Arrange
      mockQueryBuilder.getOne.mockResolvedValueOnce(null);

      // Act & Assert
      await expect(service.completeDocument(envelopeId)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.completeDocument(envelopeId)).rejects.toThrow(
        'Document with envelopeId env-123 not found or already complete',
      );
    });

    it('should throw NotFoundException when transaction not found', async () => {
      // Arrange
      mockQueryBuilder.getOne.mockResolvedValueOnce(mockDocument);
      // Mock a 404 error from the transaction client (wrapped by withMicroserviceErrorHandling)
      const notFoundError: any = new Error('Transaction not found');
      notFoundError.response = {
        status: 404,
        data: { message: 'Transaction not found' },
      };
      notFoundError.isAxiosError = true;
      mockTransactionClient.findOne.mockRejectedValueOnce(notFoundError);

      // Act & Assert
      await expect(service.completeDocument(envelopeId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should return early when transaction is already closed', async () => {
      // Arrange
      const closedTransaction = {
        transaction: {
          id: 'trans-1',
          status: TransactionStatus.CLOSED,
        },
      };
      mockQueryBuilder.getOne.mockResolvedValueOnce(mockDocument);
      mockTransactionClient.findOne.mockResolvedValueOnce(closedTransaction);

      // Act
      await service.completeDocument(envelopeId);

      // Assert
      expect(mockTransactionClient.update).not.toHaveBeenCalled();
      expect(mockDocumentStorageService.getDocument).not.toHaveBeenCalled();
    });

    it('should throw error when transaction update fails', async () => {
      // Arrange
      mockQueryBuilder.getOne.mockResolvedValueOnce(mockDocument);
      mockTransactionClient.findOne.mockResolvedValueOnce(mockTransaction);
      // Mock an error from the transaction client
      const updateError: any = new Error('Update failed');
      updateError.response = {
        status: 500,
        data: { message: 'Update failed' },
      };
      updateError.isAxiosError = true;
      mockTransactionClient.update.mockRejectedValueOnce(updateError);

      // Act & Assert
      // The error message is now wrapped by withMicroserviceErrorHandling
      await expect(service.completeDocument(envelopeId)).rejects.toThrow(
        'Failed to update brokerage transaction',
      );
    });

    it('should revert transaction status when document download fails', async () => {
      // Arrange
      mockQueryBuilder.getOne.mockResolvedValueOnce(mockDocument);
      mockTransactionClient.findOne.mockResolvedValueOnce(mockTransaction);
      mockTransactionClient.update
        .mockResolvedValueOnce({}) // First call succeeds
        .mockResolvedValueOnce({}); // Revert call succeeds
      mockDocumentStorageService.getDocument.mockRejectedValueOnce(
        new Error('Download failed'),
      );

      // Act & Assert
      await expect(service.completeDocument(envelopeId)).rejects.toThrow(
        'Failed to download document from DocuSign: Download failed',
      );
      expect(mockTransactionClient.update).toHaveBeenCalledTimes(2);
      expect(mockTransactionClient.update).toHaveBeenLastCalledWith('trans-1', {
        status: TransactionStatus.PENDING,
      });
    });

    it('should throw error when S3 upload fails', async () => {
      // Arrange
      mockQueryBuilder.getOne.mockResolvedValueOnce(mockDocument);
      mockTransactionClient.findOne.mockResolvedValueOnce(mockTransaction);
      mockTransactionClient.update.mockResolvedValueOnce({});
      mockDocumentStorageService.getDocument.mockResolvedValueOnce(
        mockDownloadResponse,
      );
      mockDocumentStorageService.uploadDocumentToS3.mockRejectedValueOnce(
        new Error('Upload failed'),
      );

      // Act & Assert
      await expect(service.completeDocument(envelopeId)).rejects.toThrow(
        'Failed to upload document to S3: Upload failed',
      );
    });

    it('should rollback transaction when database operation fails', async () => {
      // Arrange
      mockQueryBuilder.getOne.mockResolvedValueOnce(mockDocument);
      mockTransactionClient.findOne.mockResolvedValueOnce(mockTransaction);
      mockTransactionClient.update.mockResolvedValueOnce({});
      mockDocumentStorageService.getDocument.mockResolvedValueOnce(
        mockDownloadResponse,
      );
      mockDocumentStorageService.uploadDocumentToS3.mockResolvedValueOnce(
        mockUploadResponse,
      );

      const mockQueryRunner = mockDataSource.createQueryRunner();
      mockQueryRunner.manager.save.mockRejectedValueOnce(
        new Error('DB save failed'),
      );

      // Act & Assert
      await expect(service.completeDocument(envelopeId)).rejects.toThrow(
        'Failed to create document storage record: DB save failed',
      );
      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();
    });
  });
});
