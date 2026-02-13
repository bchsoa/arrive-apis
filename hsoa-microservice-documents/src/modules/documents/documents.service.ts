import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import {
  BaseRepository,
  getErrorMessage,
  withMicroserviceErrorHandling,
} from '@hsoa/hsoa-library-commons';
import {
  CreateDocumentRequest,
  CreateDocumentResponse,
  DocumentStatus,
  DownloadDocusignDocumentResponse,
  FileType,
  GetDocumentResponse,
  GetDocumentsResponse,
  ProviderCode,
  StorageProvider,
  UpdateDocumentRequest,
  UploadDocumentToS3Response,
  BusinessType,
} from '@hsoa/hsoa-api-documents';
import { DocumentEntity, parseDocData } from './entities/document.entity';
import { DocumentConverter } from './converters/document.converter';
import {
  BrokerageTransactionClient,
  BrokerageTransactionDocumentClient,
  GetBrokerageTransactionResponse,
  TransactionStatus,
  PartyType,
  PartyClient,
  Party,
} from '@hsoa/hsoa-api-brokerage';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { DocumentStorageService } from '../document-storage/document-storage.service';
import { DocumentStorageEntity } from '../document-storage/entities/document-storage.entity';
import { DocumentTypesService } from '../document-types/document-types.service';
import { DocumentTemplatesService } from '../document-templates/document-templates.service';
import { EsignDocumentEntity } from '../esign-documents/entities/esign-document.entity';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import {
  EmailClient,
  EmailRecipientModel,
  EmailTemplate,
  SendEmailResponse,
} from '@hsoa/hsoa-api-messaging';
import { UserClient, GetUserResponse } from '@hsoa/hsoa-api-auth';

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
    private readonly transactionDocumentClient: BrokerageTransactionDocumentClient,
    private readonly documentStorageService: DocumentStorageService,
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly emailClient: EmailClient,
    private readonly partyClient: PartyClient,
    private readonly userClient: UserClient,
    private readonly configService: ConfigService,
    private readonly documentConverter: DocumentConverter,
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
        DocumentsService.name,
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
        DocumentsService.name,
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

    // Use database transaction to ensure document and esign document are created atomically
    const saved = await this.dataSource.transaction(async (entityManager) => {
      const savedDoc = await entityManager.save(DocumentEntity, document);

      // Create esign document within same transaction if DocuSign template
      if (
        savedDoc?.documentTemplate.templateProviderCode ===
        ProviderCode.DOCUSIGN
      ) {
        const esignDocument = new EsignDocumentEntity();
        esignDocument.document = savedDoc;
        esignDocument.eSignProviderCode = ProviderCode.DOCUSIGN;
        esignDocument.providerEnvelopeId =
          savedDoc.docDataJson?.envelopeId ?? '';
        esignDocument.requestJson = JSON.stringify('{}');
        esignDocument.responseJson = JSON.stringify('{}');
        esignDocument.status = TransactionStatus.PENDING;
        esignDocument.createdBy = 'system';

        const savedEsignDoc = await entityManager.save(
          EsignDocumentEntity,
          esignDocument,
        );

        this.logger.info(
          `Created Esign Document ${savedEsignDoc.id}`,
          DocumentsService.name,
        );
      }

      return savedDoc;
    });

    // External service call - happens after transaction completes
    if (saved.businessType === BusinessType.BROKERAGE) {
      await withMicroserviceErrorHandling(
        () =>
          this.transactionDocumentClient.create({
            transactionId: saved.businessTransactionId,
            documentId: saved.id,
            documentName: saved.documentName,
            documentTypeId: saved.documentType.id,
          }),
        `Failed to create transaction document linkage for document ${saved.id}`,
        this.logger,
        DocumentsService.name,
      );

      this.logger.info(
        `Created BrokerageTransactionDocument for document ${saved.id}`,
        DocumentsService.name,
      );
    }

    return { id: saved.id };
  }

  async findAll(): Promise<GetDocumentsResponse> {
    const documents = await this.documentsRepo.find();
    return {
      documents: this.documentConverter.convertManyToModels(documents),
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
        DocumentsService.name,
      );
      throw new NotFoundException(`Document with ID ${id} not found`);
    }

    return { document: this.documentConverter.convertToModel(document) };
  }

  async findByIds(ids: string[]): Promise<GetDocumentsResponse> {
    if (ids.length === 0) {
      return { documents: [] };
    }

    const documents = await this.documentsRepo.find({
      where: { id: In(ids) },
    });
    return {
      documents: this.documentConverter.convertManyToModels(documents),
    };
  }

  async update(id: string, request: UpdateDocumentRequest): Promise<void> {
    const document = await this.documentsRepo.findOne({
      where: { id },
    });

    if (!document) {
      this.logger.error(
        `Document with ID ${id} not found`,
        undefined,
        DocumentsService.name,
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

  async completeDocument(envelopeId: string): Promise<string | undefined> {
    this.logger.info(
      `[DOCUMENTS_SERVICE] - Starting document completion for envelope: ${envelopeId}`,
      DocumentsService.name,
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
        `[DOCUMENTS_SERVICE] - Document with envelopeId ${envelopeId} not found or already complete`,
        undefined,
        DocumentsService.name,
      );
      throw new NotFoundException(
        `[DOCUMENTS_SERVICE] - Document with envelopeId ${envelopeId} not found or already complete`,
      );
    }

    this.logger.info(
      `[DOCUMENTS_SERVICE] - Found document wit id ${document.id} for envelopeId: ${envelopeId}`,
    );

    this.logger.info(
      `[DOCUMENTS_SERVICE] - Transaction ID for found document with id ${document.id} is: ${document.businessTransactionId}`,
    );

    // Step 2: Fetch brokerage transaction (external service call)
    const transactionRes: GetBrokerageTransactionResponse =
      await withMicroserviceErrorHandling<GetBrokerageTransactionResponse>(
        () => this.transactionClient.findOne(document.businessTransactionId),
        `Brokerage Transaction with ID ${document.businessTransactionId} not found`,
        this.logger,
        DocumentsService.name,
      );

    // Step 3: Check if transaction is already closed
    if (
      transactionRes.transaction.status === TransactionStatus.CLOSED ||
      transactionRes.transaction.status === TransactionStatus.COMPLETED
    ) {
      this.logger.info(
        '[DOCUMENTS_SERVICE] - Transaction is already closed or completed. No document upload necessary',
        DocumentsService.name,
      );
      return;
    }

    // Step 4: Update brokerage transaction status (external service - not transactional)
    // If this fails, the webhook will retry
    try {
      await withMicroserviceErrorHandling<void>(
        () =>
          this.transactionClient.update(transactionRes.transaction.id, {
            status: TransactionStatus.COMPLETED,
          }),
        `[DOCUMENTS_SERVICE] - Failed to update brokerage transaction ${transactionRes.transaction.id}`,
        this.logger,
        DocumentsService.name,
      );
      this.logger.info(
        '[DOCUMENTS_SERVICE] - Updated Brokerage Transaction status to COMPLETED',
        DocumentsService.name,
      );
    } catch (error: unknown) {
      const errorMessage = getErrorMessage(error);
      this.logger.error(
        `[DOCUMENTS_SERVICE] - Failed to update brokerage transaction status: ${errorMessage}`,
        undefined,
        DocumentsService.name,
      );
      throw new Error(
        `[DOCUMENTS_SERVICE] - Failed to update brokerage transaction: ${errorMessage}`,
      );
    }

    // Step 5: Download document from DocuSign (external service - idempotent read)
    let downloadResponse: DownloadDocusignDocumentResponse;
    try {
      downloadResponse = await this.documentStorageService.getDocument({
        documentId: document.id,
        envelopeId: envelopeId,
      });
      this.logger.info(
        `[DOCUMENTS_SERVICE] - Downloaded document from DocuSign: ${downloadResponse.fileName}`,
        DocumentsService.name,
      );
    } catch (error: unknown) {
      const errorMessage = getErrorMessage(error);
      this.logger.error(
        `[DOCUMENTS_SERVICE] - Failed to download document from DocuSign: ${errorMessage}`,
        undefined,
        DocumentsService.name,
      );
      // Critical failure - need to compensate by reverting brokerage status
      try {
        await withMicroserviceErrorHandling<void>(
          () =>
            this.transactionClient.update(transactionRes.transaction.id, {
              status: transactionRes.transaction.status, // Revert to original status
            }),
          `[DOCUMENTS_SERVICE] - Failed to revert brokerage transaction ${transactionRes.transaction.id}`,
          this.logger,
          DocumentsService.name,
        );
        this.logger.info(
          '[DOCUMENTS_SERVICE] - Reverted brokerage transaction status',
          DocumentsService.name,
        );
      } catch (revertError: unknown) {
        const revertErrorMessage = getErrorMessage(revertError);
        this.logger.error(
          `[DOCUMENTS_SERVICE] - Failed to revert brokerage transaction status: ${revertErrorMessage}`,
          undefined,
          DocumentsService.name,
        );
      }
      throw new Error(
        `[DOCUMENTS_SERVICE] - Failed to download document from DocuSign: ${errorMessage}`,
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
      this.logger.info(
        `[DOCUMENTS_SERVICE] - Document uploaded to S3 ${JSON.stringify(loggedUploadResponse)}`,
        DocumentsService.name,
      );
    } catch (error: unknown) {
      const errorMessage = getErrorMessage(error);
      this.logger.error(
        `[DOCUMENTS_SERVICE] - Failed to upload to S3: ${errorMessage}`,
        undefined,
        DocumentsService.name,
      );
      throw new Error(
        `[DOCUMENTS_SERVICE] - Failed to upload document to S3: ${errorMessage}`,
      );
    }

    // Step 7: Create document storage record and update document status (TRANSACTIONAL)
    // This is the critical local DB operation that must be atomic
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      this.logger.info(
        '[DOCUMENTS_SERVICE] - Starting database transaction for document storage',
        DocumentsService.name,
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
          fileUri: uploadResponse.s3Uri,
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
      this.logger.info(
        '[DOCUMENTS_SERVICE] - Database transaction committed successfully',
        DocumentsService.name,
      );
      this.logger.info(
        `[DOCUMENTS_SERVICE] - Document completion successful for envelope: ${envelopeId}`,
        DocumentsService.name,
      );
    } catch (error: unknown) {
      // Rollback transaction on error
      await queryRunner.rollbackTransaction();
      const errorMessage = getErrorMessage(error);
      this.logger.error(
        `[DOCUMENTS_SERVICE] - Database transaction failed, rolled back: ${errorMessage}`,
        undefined,
        DocumentsService.name,
      );
      this.logger.error(
        `[DOCUMENTS_SERVICE] - CRITICAL: Document uploaded to S3 but DB record creation failed. Manual cleanup may be needed for S3 key: ${uploadResponse.key}`,
        undefined,
        DocumentsService.name,
      );
      throw new Error(
        `[DOCUMENTS_SERVICE] - Failed to create document storage record: ${errorMessage}`,
      );
    } finally {
      // Release query runner
      await queryRunner.release();
    }

    // Step 8: Send courtesy notification emails (non-transactional)
    const agreement =
      transactionRes.transaction.brokerageTransactionAgreements.at(0);
    if (!agreement) {
      this.logger.error(
        `[DOCUMENTS_SERVICE] - Failed to retrieve agreement data for transaction`,
        DocumentsService.name,
      );
      throw new InternalServerErrorException(
        '[DOCUMENTS_SERVICE] - Failed to retrieve agreement data for transaction',
      );
    }

    // custom signed url should be valid until at least the contract end date
    const endDate = new Date(agreement.endDate);
    const secondsTillEndDate = Math.floor(
      (endDate.getTime() - Date.now()) / 1000 + 24 * 60 * 60,
    );

    const signedUrl =
      await this.documentStorageService.getCustomSignedUrlForDocument(
        document.id,
        secondsTillEndDate,
      );

    this.sendCompletedBAANotificationEmails(
      transactionRes.transaction.id,
      signedUrl,
    ).catch((error) => {
      this.logger.error(
        `[DOCUMENTS_SERVICE] - Failed to send BAA notification emails: ${getErrorMessage(error)}`,
        error instanceof Error ? error.stack : undefined,
        DocumentsService.name,
      );
    });

    // Step 9: Send completed document to agent's office (non-transactional)
    this.sendCompletedDocumentToAgentsOffice(
      transactionRes.transaction.id,
      uploadResponse.url,
      transactionRes.transaction.office?.tmsEmail,
    ).catch((error) => {
      this.logger.error(
        `[DOCUMENTS_SERVICE] - Failed to send completed document to agents office: ${getErrorMessage(error)}`,
        error instanceof Error ? error.stack : undefined,
        DocumentsService.name,
      );
    });
  }

  private async sendCompletedDocumentToAgentsOffice(
    transactionId: string,
    signedUrl: string,
    officeTmsEmail?: string,
  ): Promise<void> {
    if (!officeTmsEmail) {
      this.logger.warn(
        `[DOCUMENTS_SERVICE] - No office TMS email provided for transaction Id ${transactionId}, skipping sendCompletedDocumentToAgentsOffice`,
        DocumentsService.name,
      );
      return;
    }

    this.logger.info(
      `[DOCUMENTS_SERVICE] - sendCompletedDocumentToAgentsOffice, Getting parties for transaction Id ${transactionId}`,
      DocumentsService.name,
    );

    const partiesResponse = await withMicroserviceErrorHandling(
      () => this.partyClient.findByTransactionId(transactionId),
      `Failed to retrieve parties for transaction ${transactionId}`,
      this.logger,
      DocumentsService.name,
    );
    const primaryBuyerParty = partiesResponse.parties.find(
      (p) => p.partyType === PartyType.BUYER,
    );
    const coBuyerParties = partiesResponse.parties.filter(
      (p) => p.partyType === PartyType.COBUYER,
    );

    let subject = 'Buyer Rep Agreement';
    let body = 'Buyer Rep Agreement from Arrive for';

    if (primaryBuyerParty?.userId) {
      const primaryBuyerUser =
        await withMicroserviceErrorHandling<GetUserResponse>(
          () => this.userClient.findOne(primaryBuyerParty.userId),
          `[DOCUMENTS_SERVICE] - User with ID ${primaryBuyerParty.userId} not found`,
          this.logger,
          DocumentsService.name,
        );

      if (primaryBuyerUser) {
        subject += ` - ${primaryBuyerUser.user.firstName} ${primaryBuyerUser.user.lastName}`;
        body += ` - ${primaryBuyerUser.user.firstName} ${primaryBuyerUser.user.lastName}`;
      }
    }

    for (const [index, coBuyerParty] of coBuyerParties.entries()) {
      if (coBuyerParty?.userId) {
        const coBuyerUser =
          await withMicroserviceErrorHandling<GetUserResponse>(
            () => this.userClient.findOne(coBuyerParty.userId),
            `[DOCUMENTS_SERVICE] - User with ID ${coBuyerParty.userId} not found`,
            this.logger,
            DocumentsService.name,
          );

        if (coBuyerUser) {
          // Only append to subject if it's the first coBuyer
          if (index === 0) {
            subject += ` - ${coBuyerUser.user.firstName} ${coBuyerUser.user.lastName}`;
          }

          body += ` - ${coBuyerUser.user.firstName} ${coBuyerUser.user.lastName}`;
        }
      }
    }

    try {
      const res: SendEmailResponse = await withMicroserviceErrorHandling(
        () =>
          this.emailClient.sendEmail({
            to: officeTmsEmail,
            replyTo: 'no-reply@arrivehome.net',
            subject,
            text: body,
            html: this.generateHtmlBody(body),
            messageCategories: 'signedDocsToOffice',
            attachmentUrls: [
              {
                url: signedUrl,
                name: 'SignedBuyerAgencyAgreement.pdf',
              },
            ],
          }),
        `Failed to send email to agents office ${officeTmsEmail}`,
        this.logger,
        DocumentsService.name,
      );
      this.logger.info(
        `[DOCUMENTS_SERVICE] -  sent successfully to agents ofice! Response: ${JSON.stringify(res)}`,
        DocumentsService.name,
      );
    } catch (error) {
      //Warning only - email failure shouldn't block document completion
      this.logger.warn(
        `[DOCUMENTS_SERVICE] -  Failed to send email to agents office: ${error instanceof Error ? error.message : String(error)}`,
        DocumentsService.name,
      );
    }
  }

  private generateHtmlBody(text: string): string {
    // Convert newlines to breaks
    const body = text.replace(/\n/g, '<br />');

    return `
    <html>
      <body>
        <div>
          <p>${body}</p>
        </div>
      </body>
    </html>
  `;
  }

  private async sendCompletedBAANotificationEmails(
    transactionId: string,
    signedUrl: string,
  ): Promise<void> {
    this.logger.info(
      `[DOCUMENTS_SERVICE] - Getting parties for transaction Id ${transactionId}`,
      DocumentsService.name,
    );

    const buyerAgentUsers: Array<GetUserResponse> = [];
    const partiesResponse = await withMicroserviceErrorHandling(
      () => this.partyClient.findByTransactionId(transactionId),
      `Failed to retrieve parties for transaction ${transactionId}`,
      this.logger,
      DocumentsService.name,
    );
    const buyerAgentParties = partiesResponse.parties.filter(
      (p) => p.partyType === PartyType.BUYER_AGENT,
    );
    const primaryBuyerParty = partiesResponse.parties.find(
      (p) => p.partyType === PartyType.BUYER,
    );
    const buyerParties = partiesResponse.parties.filter(
      (p) =>
        p.partyType === PartyType.BUYER || p.partyType === PartyType.COBUYER,
    );

    /* These error checks are insurance against unlikely bad data. */
    if (buyerAgentParties.length === 0) {
      this.logger.warn(
        `[DOCUMENTS_SERVICE] - No buyer agent parties found for transaction Id ${transactionId}`,
        DocumentsService.name,
      );
    }
    if (!primaryBuyerParty || primaryBuyerParty === undefined) {
      this.logger.warn(
        `[DOCUMENTS_SERVICE] - No primary buyer party found for transaction Id ${transactionId}`,
        DocumentsService.name,
      );
      return;
    }
    const primaryBuyerUser =
      await withMicroserviceErrorHandling<GetUserResponse>(
        () => this.userClient.findOne(primaryBuyerParty.userId),
        `[DOCUMENTS_SERVICE] - User with ID ${primaryBuyerParty.userId} not found`,
        this.logger,
        DocumentsService.name,
      );

    for (const buyerAgentParty of buyerAgentParties) {
      const buyerAgentUserId = buyerAgentParty.userId;
      buyerAgentUsers.push(
        await withMicroserviceErrorHandling<GetUserResponse>(
          () => this.userClient.findOne(buyerAgentUserId),
          `[DOCUMENTS_SERVICE] - User with ID ${buyerAgentUserId} not found`,
          this.logger,
          DocumentsService.name,
        ),
      );
    }

    // Send to all buyers individually
    if (buyerAgentUsers[0]) {
      for (const buyerParty of buyerParties) {
        this.sendCompletedBAABuyerNotificationEmail(
          buyerParty,
          buyerAgentUsers[0],
          signedUrl,
        ).catch((error) => {
          this.logger.error(
            `[DOCUMENTS_SERVICE] - Failed to send BAA notification email to ${buyerParty.id}: ${getErrorMessage(error)}`,
            error instanceof Error ? error.stack : undefined,
            DocumentsService.name,
          );
        });
      }
    }

    // Send to buyer agent(s)
    for (const buyerAgentUser of buyerAgentUsers) {
      if (buyerAgentUser.user.email) {
        const recipientBuyerAgent: EmailRecipientModel = {
          firstName: buyerAgentUser.user.firstName || '',
          lastName: buyerAgentUser.user.lastName || '',
          emailAddress: buyerAgentUser.user.email || '',
        };

        try {
          const res: SendEmailResponse = await withMicroserviceErrorHandling(
            () =>
              this.emailClient.sendTemplatedEmail({
                recipient: recipientBuyerAgent,
                template: EmailTemplate.BAA_COMPLETED_AGENT_EMAIL,
                data: {
                  url: this.configService.getAppUrl('agent'),
                  buyerFirstName: primaryBuyerUser.user.firstName ?? '',
                  buyerLastName: primaryBuyerUser.user.lastName ?? '',
                },
              }),
            `Failed to send email to buyer agent ${recipientBuyerAgent.emailAddress}`,
            this.logger,
            DocumentsService.name,
          );
          this.logger.info(
            `[DOCUMENTS_SERVICE] -  sent successfully to buyer agent! Response: ${JSON.stringify(res)}`,
            DocumentsService.name,
          );
        } catch (error) {
          //Warning only - email failure shouldn't block document completion
          this.logger.warn(
            `[DOCUMENTS_SERVICE] -  Failed to send email to buyer agent: ${error instanceof Error ? error.message : String(error)}`,
            DocumentsService.name,
          );
        }
      }
    }
  }

  private async sendCompletedBAABuyerNotificationEmail(
    buyerParty: Party,
    primaryBuyerAgent: GetUserResponse,
    signedUrl: string,
  ): Promise<void> {
    const buyerUserId = buyerParty.userId;
    const buyerUser = await withMicroserviceErrorHandling<GetUserResponse>(
      () => this.userClient.findOne(buyerUserId),
      `[DOCUMENTS_SERVICE] - User with ID ${buyerUserId} not found`,
      this.logger,
      DocumentsService.name,
    );

    const recipientBuyer: EmailRecipientModel = {
      firstName: buyerUser.user.firstName || '',
      lastName: buyerUser.user.lastName || '',
      emailAddress: buyerUser.user.email,
      partyId: buyerParty.id || '',
    };

    if (primaryBuyerAgent.user.email) {
      const recipientBuyerAgent: EmailRecipientModel = {
        firstName: primaryBuyerAgent.user.firstName || '',
        lastName: primaryBuyerAgent.user.lastName || '',
        emailAddress: primaryBuyerAgent.user.email,
      };

      const res: SendEmailResponse = await withMicroserviceErrorHandling(
        () =>
          this.emailClient.sendTemplatedEmail({
            recipient: recipientBuyer,
            sender: recipientBuyerAgent,
            template: EmailTemplate.BAA_COMPLETED_BUYER_EMAIL,
            data: {
              agentFirstName: primaryBuyerAgent.user.firstName || '',
              agentLastName: primaryBuyerAgent.user.lastName || '',
              agentPhoneNumber: primaryBuyerAgent.user.phone || '',
              agentEmail: primaryBuyerAgent.user.email || '',
              // TODO: Replace with actual brokerage name
              brokerageName: 'Long Realty',
              url: signedUrl,
            },
          }),
        `Failed to send email to ${recipientBuyer.emailAddress}`,
        this.logger,
        DocumentsService.name,
      );
      this.logger.info(
        `[DOCUMENTS_SERVICE] -  sent to ${recipientBuyer.emailAddress} successfully! Response: ${JSON.stringify(res)}`,
        DocumentsService.name,
      );
    }
  }
}
