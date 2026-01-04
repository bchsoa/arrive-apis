import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import {
  getErrorMessage,
  withMicroserviceErrorHandling,
} from '@hsoa/hsoa-library-commons';
import {
  CreateDocumentRequest,
  CreateDocumentResponse,
  CreateEsignDocumentResponse,
  DocumentStatus,
  DownloadDocusignDocumentResponse,
  FileType,
  GetDocumentResponse,
  GetDocumentsResponse,
  ProviderCode,
  StorageProvider,
  UpdateDocumentRequest,
  UploadDocumentToS3Response,
} from '@hsoa/hsoa-api-documents';
import { DocumentEntity, parseDocData } from './entities/document.entity';
import {
  convertDocumentEntities,
  convertDocumentEntity,
} from './converters/document.converter';
import {
  BrokerageTransactionClient,
  GetBrokerageTransactionResponse,
  TransactionStatus,
} from '@hsoa/hsoa-api-brokerage';
import { EsignDocumentsService } from '../esign-documents/esign-documents.service';
import { DocumentStorageService } from '../document-storage/document-storage.service';
import { DocumentStorageEntity } from '../document-storage/entities/document-storage.entity';
import { DocumentTypesService } from '../document-types/document-types.service';
import { DocumentTemplatesService } from '../document-templates/document-templates.service';
import { BaseRepository } from '@hsoa/hsoa-library-commons';
import { LoggerService } from '@hsoa/hsoa-library-logging';

@Injectable()
export class DocumentsService {
  private readonly documentsRepo: BaseRepository<DocumentEntity>;

  constructor(
    private readonly logger: LoggerService,
    @InjectRepository(DocumentEntity)
    documentRepository: Repository<DocumentEntity>,
    private readonly documentTypeService: DocumentTypesService,
    private readonly documentTemplateService: DocumentTemplatesService,
    private readonly transactionClient: BrokerageTransactionClient,
    private readonly esignDocumentsService: EsignDocumentsService,
    private readonly documentStorageService: DocumentStorageService,
    private readonly dataSource: DataSource,
  ) {
    this.documentsRepo = new BaseRepository(documentRepository);
  }

  async create(
    request: CreateDocumentRequest,
  ): Promise<CreateDocumentResponse> {
    const documentType = await this.documentTypeService.findOne(
      request.documentTypeId,
    );

    if (!documentType) {
      this.logger.error(
        `Document type ${request.documentTypeId} not found`,
        undefined,
        // eslint-disable-next-line prettier/prettier
        DocumentsService.name
      );
      throw new NotFoundException(
        `Document type ${request.documentTypeId} not found`,
      );
    }

    const documentTemplate = await this.documentTemplateService.findOne(
      request.documentTemplateId,
    );

    if (!documentTemplate) {
      this.logger.error(
        `Document template ${request.documentTemplateId} not found`,
        undefined,
        // eslint-disable-next-line prettier/prettier
        DocumentsService.name
      );
      throw new NotFoundException(
        `Document template ${request.documentTemplateId} not found`,
      );
    }

    const document = this.documentsRepo.create({
      ...request,
      documentType: documentType.documentType,
      documentTemplate: documentTemplate.documentTemplate,
      // Parse the JSON string from the request into a typed DocData object
      docDataJson: request.docDataJson
        ? parseDocData(request.docDataJson)
        : undefined,
      versionNumber: request.versionNumber ?? 1,
      hidden: request.hidden ?? false,
      createdBy: request.createdBy || 'system',
    });

    const saved = await this.documentsRepo.save(document);

    if (
      saved?.documentTemplate.templateProviderCode === ProviderCode.DOCUSIGN
    ) {
      const createEsignDocumentResponse: CreateEsignDocumentResponse =
        await this.esignDocumentsService.create({
          documentId: document.id,
          eSignProviderCode: ProviderCode.DOCUSIGN,
          providerEnvelopeId: document.docDataJson?.envelopeId ?? '',
          requestJson: JSON.stringify('{}'),
          responseJson: JSON.stringify('{}'),
          status: TransactionStatus.CLOSED,
          createdBy: 'system',
        });

      this.logger.log(
        `Created Esign Document ${JSON.stringify(createEsignDocumentResponse)}`,
        // eslint-disable-next-line prettier/prettier
        DocumentsService.name
      );
    }

    return { id: saved.id };
  }

  async findAll(): Promise<GetDocumentsResponse> {
    const documents = await this.documentsRepo.find();
    return {
      documents: convertDocumentEntities(documents),
    };
  }

  async findOne(id: string): Promise<GetDocumentResponse> {
    const document = await this.documentsRepo.findOne({
      where: { id },
    });

    if (!document) {
      this.logger.error(
        `Document with ID ${id} not found`,
        undefined,
        // eslint-disable-next-line prettier/prettier
        DocumentsService.name
      );
      throw new NotFoundException(`Document with ID ${id} not found`);
    }

    return { document: convertDocumentEntity(document) };
  }

  async update(id: string, request: UpdateDocumentRequest): Promise<void> {
    const document = await this.documentsRepo.findOne({
      where: { id },
    });

    if (!document) {
      this.logger.error(
        `Document with ID ${id} not found`,
        undefined,
        // eslint-disable-next-line prettier/prettier
        DocumentsService.name
      );
      throw new NotFoundException(`Document with ID ${id} not found`);
    }

    // Parse docDataJson if it's provided in the request
    const { docDataJson, ...restOfRequest } = request;
    const parsedDocDataJson = docDataJson
      ? parseDocData(docDataJson)
      : undefined;

    await this.documentsRepo.save({
      ...document,
      ...restOfRequest,
      ...(parsedDocDataJson && { docDataJson: parsedDocDataJson }),
    });
  }

  async remove(id: string): Promise<void> {
    // Soft delete: set deleted=true and deletedAt timestamp
    // update() will silently succeed if document doesn't exist (affected: 0)
    await this.documentsRepo.update(id, {
      deleted: true,
      deletedAt: new Date(),
    });
  }

  async completeDocument(envelopeId: string): Promise<void> {
    this.logger.log(
      `Starting document completion for envelope: ${envelopeId}`,
      // eslint-disable-next-line prettier/prettier
      DocumentsService.name
    );

    // Step 1: Find the document that is NOT already complete
    // Note: Using createQueryBuilder requires manual deleted filter
    const document = await this.documentsRepo
      .createQueryBuilder('document')
      .where("document.doc_data_json->>'envelopeId' = :envelopeId", {
        envelopeId,
      })
      .andWhere('document.status != :completeStatus', {
        completeStatus: DocumentStatus.COMPLETE,
      })
      .andWhere('document.deleted = :deleted', { deleted: false })
      .getOne();

    if (!document) {
      this.logger.error(
        `Document with envelopeId ${envelopeId} not found or already complete`,
        undefined,
        // eslint-disable-next-line prettier/prettier
        DocumentsService.name
      );
      throw new NotFoundException(
        `Document with envelopeId ${envelopeId} not found or already complete`,
      );
    }

    // Step 2: Fetch brokerage transaction (external service call)
    const transaction: GetBrokerageTransactionResponse =
      await withMicroserviceErrorHandling<GetBrokerageTransactionResponse>(
        () => this.transactionClient.findOne(document.businessTransactionId),
        `Brokerage Transaction with ID ${document.businessTransactionId} not found`,
      );

    // Step 3: Check if transaction is already closed
    if (transaction.transaction.status === TransactionStatus.CLOSED) {
      this.logger.log(
        'Transaction is already closed. No document upload necessary',
        // eslint-disable-next-line prettier/prettier
        DocumentsService.name
      );
      return;
    }

    // Step 4: Update brokerage transaction status (external service - not transactional)
    // If this fails, the webhook will retry
    try {
      await withMicroserviceErrorHandling<void>(
        () =>
          this.transactionClient.update(transaction.transaction.id, {
            status: TransactionStatus.CLOSED,
          }),
        `Failed to update brokerage transaction ${transaction.transaction.id}`,
      );
      this.logger.log(
        'Updated Brokerage Transaction status to CLOSED',
        // eslint-disable-next-line prettier/prettier
        DocumentsService.name
      );
    } catch (error: unknown) {
      const errorMessage = getErrorMessage(error);
      this.logger.error(
        `Failed to update brokerage transaction status: ${errorMessage}`,
        undefined,
        // eslint-disable-next-line prettier/prettier
        DocumentsService.name
      );
      throw new Error(
        `Failed to update brokerage transaction: ${errorMessage}`,
      );
    }

    // Step 5: Download document from DocuSign (external service - idempotent read)
    let downloadResponse: DownloadDocusignDocumentResponse;
    try {
      downloadResponse = await this.documentStorageService.getDocument({
        documentId: document.id,
        envelopeId: envelopeId,
      });
      this.logger.log(
        `Downloaded document from DocuSign: ${downloadResponse.fileName}`,
        // eslint-disable-next-line prettier/prettier
        DocumentsService.name
      );
    } catch (error: unknown) {
      const errorMessage = getErrorMessage(error);
      this.logger.error(
        `Failed to download document from DocuSign: ${errorMessage}`,
        undefined,
        // eslint-disable-next-line prettier/prettier
        DocumentsService.name
      );
      // Critical failure - need to compensate by reverting brokerage status
      try {
        await withMicroserviceErrorHandling<void>(
          () =>
            this.transactionClient.update(transaction.transaction.id, {
              status: transaction.transaction.status, // Revert to original status
            }),
          `Failed to revert brokerage transaction ${transaction.transaction.id}`,
        );
        this.logger.log(
          'Reverted brokerage transaction status',
          // eslint-disable-next-line prettier/prettier
          DocumentsService.name
        );
      } catch (revertError: unknown) {
        const revertErrorMessage = getErrorMessage(revertError);
        this.logger.error(
          `Failed to revert brokerage transaction status: ${revertErrorMessage}`,
          undefined,
          // eslint-disable-next-line prettier/prettier
          DocumentsService.name
        );
      }
      throw new Error(
        `Failed to download document from DocuSign: ${errorMessage}`,
      );
    }

    // Step 6: Upload to S3 (external service - creates side effect)
    let uploadResponse: UploadDocumentToS3Response;
    try {
      uploadResponse = await this.documentStorageService.uploadDocumentToS3(
        document.id,
        envelopeId,
        downloadResponse.fileName,
        downloadResponse.content,
      );
      const loggedUploadResponse = {
        url: uploadResponse.url,
        bucket: uploadResponse.bucket,
        key: uploadResponse.key,
        size: uploadResponse.size,
      };
      this.logger.log(
        `Document uploaded to S3 ${JSON.stringify(loggedUploadResponse)}`,
        // eslint-disable-next-line prettier/prettier
        DocumentsService.name
      );
    } catch (error: unknown) {
      const errorMessage = getErrorMessage(error);
      this.logger.error(
        `Failed to upload to S3: ${errorMessage}`,
        undefined,
        // eslint-disable-next-line prettier/prettier
        DocumentsService.name
      );
      throw new Error(`Failed to upload document to S3: ${errorMessage}`);
    }

    // Step 7: Create document storage record and update document status (TRANSACTIONAL)
    // This is the critical local DB operation that must be atomic
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      this.logger.log(
        'Starting database transaction for document storage',
        // eslint-disable-next-line prettier/prettier
        DocumentsService.name
      );

      // Create document storage record within transaction
      const documentStorageEntity = queryRunner.manager
        .getRepository(DocumentStorageEntity)
        .create({
          document: document,
          fileName: downloadResponse.fileName,
          fileSize: uploadResponse.size,
          fileType: FileType.PDF,
          storageProviderCode: StorageProvider.AWS_S3,
          fileUrl: uploadResponse.url,
          checksum: uploadResponse.etag || '',
          versionNumber: 1,
          createdBy: 'system',
          enabled: true,
        });

      await queryRunner.manager.save(documentStorageEntity);

      // Update document status to COMPLETE within same transaction
      await queryRunner.manager.update(
        DocumentEntity,
        { id: document.id },
        { status: DocumentStatus.COMPLETE },
      );

      // Commit transaction
      await queryRunner.commitTransaction();
      this.logger.log(
        'Database transaction committed successfully',
        // eslint-disable-next-line prettier/prettier
        DocumentsService.name
      );
      this.logger.log(
        `Document completion successful for envelope: ${envelopeId}`,
        // eslint-disable-next-line prettier/prettier
        DocumentsService.name
      );
    } catch (error: unknown) {
      // Rollback transaction on error
      await queryRunner.rollbackTransaction();
      const errorMessage = getErrorMessage(error);
      this.logger.error(
        `Database transaction failed, rolled back: ${errorMessage}`,
        undefined,
        // eslint-disable-next-line prettier/prettier
        DocumentsService.name
      );
      this.logger.error(
        `CRITICAL: Document uploaded to S3 but DB record creation failed. Manual cleanup may be needed for S3 key: ${uploadResponse.key}`,
        undefined,
        // eslint-disable-next-line prettier/prettier
        DocumentsService.name
      );
      throw new Error(
        `Failed to create document storage record: ${errorMessage}`,
      );
    } finally {
      // Release query runner
      await queryRunner.release();
    }
  }
}
