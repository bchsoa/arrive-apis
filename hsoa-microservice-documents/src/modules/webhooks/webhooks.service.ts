import { EsignDocumentEntity } from '../esign-documents/entities/esign-document.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Injectable, Logger } from '@nestjs/common';
import { Repository } from 'typeorm';
import { AuditLogEntity } from '../audit-logs/entities/audit-log.entity';
import {
  ProcessDocusignWebhookRequest,
  EnvelopeSummary,
} from '@hsoa/hsoa-api-documents';

@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);

  constructor(
    @InjectRepository(EsignDocumentEntity)
    private esignDocumentRepository: Repository<EsignDocumentEntity>,
    @InjectRepository(AuditLogEntity)
    private auditLogRepository: Repository<AuditLogEntity>,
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
    });

    if (!esignDocument) {
      this.logger.warn(`ESign document not found for envelope ${envelopeId}`);

      // Create audit log for webhook with no matching document
      await this.createAuditLog(
        null,
        event,
        'WARNING',
        `Recieved webhook for unknown envelope ${envelopeId}`,
        request,
      );
      return;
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
        break;

      case 'envelope-delivered':
        this.logger.log(
          `Envelope ${envelopeSummary.envelopeId} has been delivered`,
        );
        // TODO: IMPLEMENT DB Update
        break;

      case 'envelope-completed':
        this.logger.log(
          `Envelope ${envelopeSummary.envelopeId} has been completed`,
        );
        // TODO: IMPLEMENT DB Update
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
