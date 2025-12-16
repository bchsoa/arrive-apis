import { EsignDocumentEntity } from '../esign-documents/entities/esign-document.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { AuditLogEntity } from '../audit-logs/entities/audit-log.entity';
import {
  ProcessDocusignWebhookRequest,
  EnvelopeSummary,
} from '@hsoa/hsoa-api-documents';
import { DocumentsService } from '../documents/documents.service';
import { getErrorMessage } from '@hsoa/hsoa-library-commons';

@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);

  constructor(
    @InjectRepository(EsignDocumentEntity)
    private esignDocumentRepository: Repository<EsignDocumentEntity>,
    @InjectRepository(AuditLogEntity)
    private auditLogRepository: Repository<AuditLogEntity>,
    private readonly documentService: DocumentsService,
  ) {}

  async processDocusignWebhook(
    request: ProcessDocusignWebhookRequest,
  ): Promise<void> {
    const { event, data } = request;
    const { envelopeSummary } = data;
    const envelopeId = envelopeSummary.envelopeId;

    this.logger.log(`Processing ${event} for envelope ${envelopeId}`);

    // Find the esign document by provider envelope ID
    const esignDocument = await this.esignDocumentRepository.findOne({
      where: { providerEnvelopeId: envelopeId },
      relations: ['document'],
    });

    if (!esignDocument) {
      this.logger.error(`ESign document not found for envelope ${envelopeId}`);

      // Try to create audit log, but don't let it block the 404 response
      try {
        await this.createAuditLog(
          null,
          event,
          'WARNING',
          `Received webhook for unknown envelope ${envelopeId}`,
          request,
        );
      } catch (auditError: unknown) {
        this.logger.warn(
          `Failed to create audit log for unknown envelope: ${getErrorMessage(auditError)}`,
        );
      }

      throw new NotFoundException(
        `ESign document not found for envelope ${envelopeId}`,
      );
    }

    // Update esign document status
    const previousStatus = esignDocument.status;
    esignDocument.status = envelopeSummary.status;
    esignDocument.responseJson = JSON.stringify(data);

    await this.esignDocumentRepository.save(esignDocument);

    this.logger.log(
      `Updated esign document ${esignDocument.id}: ${previousStatus} -> ${envelopeSummary.status}`,
    );

    // Create audit log for the status change
    await this.createAuditLog(
      esignDocument.document.id,
      event,
      'INFO',
      `Status changed from ${previousStatus} to ${envelopeSummary.status}`,
      request,
    );

    // Handle specific event
    await this.handleEventLogic(event, esignDocument, envelopeSummary);
  }

  private async handleEventLogic(
    event: string,
    esignDocument: EsignDocumentEntity,
    envelopeSummary: EnvelopeSummary,
  ): Promise<void> {
    switch (event) {
      case 'envelope-sent':
        this.logger.log(
          `Envelope ${envelopeSummary.envelopeId} has been sent to recipients`,
        );
        // TODO: IMPLEMENT DB Update
        // This event is sent when the email notification, with a link to the envelope,
        // is sent to at least one recipient or when it is a recipient's turn to sign during Embedded signing.
        // The envelope remains in this state until all recipients have viewed the envelope.
        break;

      case 'envelope-delivered':
        this.logger.log(
          `Envelope ${envelopeSummary.envelopeId} has been delivered`,
        );
        // TODO: IMPLEMENT DB Update
        // This event is sent when all recipients have opened the envelope through the Docusign
        // signing website. This does not signify an email delivery of an envelope.
        break;

      case 'envelope-completed':
        this.logger.log(
          `Envelope ${envelopeSummary.envelopeId} has been completed`,
        );
        // TODO: IMPLEMENT DB Update
        await this.documentService.completeDocument(envelopeSummary.envelopeId);
        break;

      case 'envelope-declined':
        this.logger.warn(`Envelope ${envelopeSummary.envelopeId} was declined`);
        await this.createAuditLog(
          esignDocument.document.id,
          event,
          'WARNING',
          `Envelope declined: ${envelopeSummary.voidedReason || 'No reason provided'}`,
          envelopeSummary,
        );
        // TODO: IMPLEMENT DB Update
        break;

      case 'envelope-voided':
        this.logger.warn(`Envelope ${envelopeSummary.envelopeId} was voided`);
        await this.createAuditLog(
          esignDocument.document.id,
          event,
          'WARNING',
          `Envelope voided: ${envelopeSummary.voidedReason || 'No reason provided'}`,
          envelopeSummary,
        );
        // TODO: IMPLEMENT DB Update
        break;

      case 'recipient-completed':
        this.logger.log(
          `Recipient completed signing for envelope ${envelopeSummary.envelopeId}`,
        );
        // TODO: IMPLEMENT DB Update
        break;

      default:
        this.logger.log(`Unhandled event type: ${event}`);
    }
  }

  private async createAuditLog(
    documentId: string | null,
    event: string,
    level: string,
    message: string,
    metadata: any,
  ): Promise<void> {
    const auditLog = new AuditLogEntity();
    auditLog.tableName = 'esign_documents';
    auditLog.tablePrimaryId = documentId || 'UNKNOWN';
    auditLog.action = event;
    auditLog.changeSummary = `[${level}] ${message}`;
    auditLog.oldDataJson = '';
    auditLog.newDataJson = JSON.stringify(metadata);
    auditLog.createdBy = 'SYSTEM';

    await this.auditLogRepository.save(auditLog);
  }
}
