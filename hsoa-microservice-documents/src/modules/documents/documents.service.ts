import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { getErrorMessage } from '@hsoa/hsoa-library-commons';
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

@Injectable()
export class DocumentsService {
  private readonly logger = new Logger(DocumentsService.name);

  constructor(
    @InjectRepository(DocumentEntity)
    private documentRepository: Repository<DocumentEntity>,
    private readonly documentTypeService: DocumentTypesService,
    private readonly documentTemplateService: DocumentTemplatesService,
    private readonly transactionClient: BrokerageTransactionClient,
    private readonly esignDocumentsService: EsignDocumentsService,
    private readonly documentStorageService: DocumentStorageService,
    private readonly dataSource: DataSource,
  ) {}

  async create(
    request: CreateDocumentRequest,
  ): Promise<CreateDocumentResponse> {
    const documentType = await this.documentTypeService.findOne(
      request.documentTypeId,
    );

    if (!documentType) {
      throw new NotFoundException(
        `Document type ${request.documentTypeId} not found`,
      );
    }

    const documentTemplate = await this.documentTemplateService.findOne(
      request.documentTemplateId,
    );

    if (!documentTemplate) {
      throw new NotFoundException(
        `Document template ${request.documentTemplateId} not found`,
      );
    }

    const document = this.documentRepository.create({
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

    const saved = await this.documentRepository.save(document);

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

      this.logger.log('Created Esign Document', createEsignDocumentResponse);
    }

    return { id: saved.id };
  }

  async findAll(): Promise<GetDocumentsResponse> {
    const documents = await this.documentRepository.find();
    return {
      documents: convertDocumentEntities(documents),
    };
  }

  async findOne(id: string): Promise<GetDocumentResponse> {
    const document = await this.documentRepository.findOne({
      where: { id },
    });

    if (!document) {
      throw new NotFoundException(`Document with ID ${id} not found`);
    }

    return { document: convertDocumentEntity(document) };
  }

  async update(id: string, request: UpdateDocumentRequest): Promise<void> {
    const document = await this.documentRepository.findOne({
      where: { id },
    });

    if (!document) {
      throw new NotFoundException(`Document with ID ${id} not found`);
    }

    // Parse docDataJson if it's provided in the request
    const { docDataJson, ...restOfRequest } = request;
    const parsedDocDataJson = docDataJson
      ? parseDocData(docDataJson)
      : undefined;

    await this.documentRepository.save({
      ...document,
      ...restOfRequest,
      ...(parsedDocDataJson && { docDataJson: parsedDocDataJson }),
    });
  }

  async remove(id: string): Promise<void> {
    const document = await this.documentRepository.findOne({
      where: { id },
    });

    if (!document) {
      throw new NotFoundException(`Document with ID ${id} not found`);
    }

    await this.documentRepository.remove(document);
  }

  async completeDocument(envelopeId: string): Promise<void> {
    this.logger.log(`Starting document completion for envelope: ${envelopeId}`);

    // Step 1: Find the document that is NOT already complete
    const document = await this.documentRepository
      .createQueryBuilder('document')
      .where("document.doc_data_json->>'envelopeId' = :envelopeId", {
        envelopeId,
      })
      .andWhere('document.status != :completeStatus', {
        completeStatus: DocumentStatus.COMPLETE,
      })
      .getOne();

    if (!document) {
      this.logger.error(
        `Document with envelopeId ${envelopeId} not found or already complete`,
      );
      throw new NotFoundException(
        `Document with envelopeId ${envelopeId} not found or already complete`,
      );
    }

    // Step 2: Fetch brokerage transaction (external service call)
    const transaction: GetBrokerageTransactionResponse =
      await this.transactionClient.findOne(document.businessTransactionId);

    if (!transaction || !transaction.transaction) {
      this.logger.error(
        `Brokerage Transaction with ID ${document.businessTransactionId} not found`,
      );
      throw new NotFoundException(
        `Brokerage Transaction with ID ${document.businessTransactionId} not found`,
      );
    }

    // Step 3: Check if transaction is already closed
    if (transaction.transaction.status === TransactionStatus.CLOSED) {
      this.logger.log(
        'Transaction is already closed. No document upload necessary',
      );
      return;
    }

    // Step 4: Update brokerage transaction status (external service - not transactional)
    // If this fails, the webhook will retry
    try {
      await this.transactionClient.update(transaction.transaction.id, {
        status: TransactionStatus.CLOSED,
      });
      this.logger.log('Updated Brokerage Transaction status to CLOSED');
    } catch (error: unknown) {
      const errorMessage = getErrorMessage(error);
      this.logger.error(
        `Failed to update brokerage transaction status: ${errorMessage}`,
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
      );
    } catch (error: unknown) {
      const errorMessage = getErrorMessage(error);
      this.logger.error(
        `Failed to download document from DocuSign: ${errorMessage}`,
      );
      // Critical failure - need to compensate by reverting brokerage status
      try {
        await this.transactionClient.update(transaction.transaction.id, {
          status: transaction.transaction.status, // Revert to original status
        });
        this.logger.log('Reverted brokerage transaction status');
      } catch (revertError: unknown) {
        const revertErrorMessage = getErrorMessage(revertError);
        this.logger.error(
          `Failed to revert brokerage transaction status: ${revertErrorMessage}`,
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
      this.logger.log('Document uploaded to S3', {
        url: uploadResponse.url,
        bucket: uploadResponse.bucket,
        key: uploadResponse.key,
        size: uploadResponse.size,
      });
    } catch (error: unknown) {
      const errorMessage = getErrorMessage(error);
      this.logger.error(`Failed to upload to S3: ${errorMessage}`);
      throw new Error(`Failed to upload document to S3: ${errorMessage}`);
    }

    // Step 7: Create document storage record and update document status (TRANSACTIONAL)
    // This is the critical local DB operation that must be atomic
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      this.logger.log('Starting database transaction for document storage');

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
      this.logger.log('Database transaction committed successfully');
      this.logger.log(
        `Document completion successful for envelope: ${envelopeId}`,
      );
    } catch (error: unknown) {
      // Rollback transaction on error
      await queryRunner.rollbackTransaction();
      const errorMessage = getErrorMessage(error);
      this.logger.error(
        `Database transaction failed, rolled back: ${errorMessage}`,
      );
      this.logger.error(
        `CRITICAL: Document uploaded to S3 but DB record creation failed. Manual cleanup may be needed for S3 key: ${uploadResponse.key}`,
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
