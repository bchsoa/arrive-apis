import { DocumentSignersService } from '../document-signers/document-signers.service';
import { EsignDocumentEntity } from '../esign-documents/entities/esign-document.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Injectable, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { AuditLogEntity } from '../audit-logs/entities/audit-log.entity';
import {
  ProcessDocusignWebhookRequest,
  EnvelopeSummary,
} from '@hsoa/hsoa-api-documents';
import { DocumentsService } from '../documents/documents.service';
import { getErrorMessage } from '@hsoa/hsoa-library-commons';
import { LoggerService } from '@hsoa/hsoa-library-logging';

@Injectable()
export class WebhooksService {
  constructor(
    @InjectRepository(EsignDocumentEntity)
    private esignDocumentRepository: Repository<EsignDocumentEntity>,
    @InjectRepository(AuditLogEntity)
    private auditLogRepository: Repository<AuditLogEntity>,
    private readonly documentService: DocumentsService,
    private readonly documentSignersService: DocumentSignersService,
    private readonly logger: LoggerService,
  ) {}

  async processDocusignWebhook(
    request: ProcessDocusignWebhookRequest,
  ): Promise<void> {
    const { event, data } = request;
    const { envelopeSummary } = data;
    const envelopeId = envelopeSummary.envelopeId;

    this.logger.log(
      `Processing ${event} for envelope ${envelopeId}`,
      // eslint-disable-next-line prettier/prettier
      WebhooksService.name
    );

    // Find the esign document by provider envelope ID
    const esignDocument = await this.esignDocumentRepository.findOne({
      where: { providerEnvelopeId: envelopeId },
      relations: ['document'],
    });

    if (!esignDocument) {
      this.logger.error(
        `ESign document not found for envelope ${envelopeId}`,
        undefined,
        // eslint-disable-next-line prettier/prettier
        WebhooksService.name
      );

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
          // eslint-disable-next-line prettier/prettier
          WebhooksService.name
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
      // eslint-disable-next-line prettier/prettier
      WebhooksService.name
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
          // eslint-disable-next-line prettier/prettier
          WebhooksService.name
        );
        await this.createAuditLog(
          esignDocument.document.id,
          event,
          'INFO',
          `Envelope sent: ${envelopeSummary.envelopeId}`,
          envelopeSummary,
        );

        esignDocument.status = 'SENT';
        await this.esignDocumentRepository.save(esignDocument);

        break;

      case 'envelope-delivered':
        this.logger.log(
          `Envelope ${envelopeSummary.envelopeId} has been delivered`,
          // eslint-disable-next-line prettier/prettier
          WebhooksService.name
        );

        await this.createAuditLog(
          esignDocument.document.id,
          event,
          'INFO',
          `Envelope delivered: ${envelopeSummary.envelopeId}`,
          envelopeSummary,
        );

        esignDocument.status = 'DELIVERED';
        await this.esignDocumentRepository.save(esignDocument);

        break;

      case 'envelope-completed':
        this.logger.log(
          `Envelope ${envelopeSummary.envelopeId} has been completed`,
          // eslint-disable-next-line prettier/prettier
          WebhooksService.name
        );
        await this.documentService.completeDocument(envelopeSummary.envelopeId);

        esignDocument.status = 'COMPLETED';
        await this.esignDocumentRepository.save(esignDocument);

        break;

      case 'envelope-declined':
        // we don't track declined envelopes at the moment, so this is just logged for now
        this.logger.warn(
          `Envelope ${envelopeSummary.envelopeId} was declined`,
          // eslint-disable-next-line prettier/prettier
          WebhooksService.name
        );
        await this.createAuditLog(
          esignDocument.document.id,
          event,
          'WARNING',
          `Envelope declined: ${envelopeSummary.voidedReason || 'No reason provided'}`,
          envelopeSummary,
        );

        esignDocument.status = 'DECLINED';
        await this.esignDocumentRepository.save(esignDocument);

        break;

      case 'envelope-voided':
        // we don't track voided envelopes at the moment, so this is just logged for now
        this.logger.log(
          `Envelope ${envelopeSummary.envelopeId} was voided`,
          // eslint-disable-next-line prettier/prettier
          WebhooksService.name
        );
        await this.createAuditLog(
          esignDocument.document.id,
          event,
          'INFO',
          `Envelope voided: ${envelopeSummary.voidedReason || 'No reason provided'}`,
          envelopeSummary,
        );

        esignDocument.status = 'VOIDED';
        await this.esignDocumentRepository.save(esignDocument);

        break;

      case 'recipient-completed':
        this.logger.log(
          `Recipient completed signing for envelope ${envelopeSummary.envelopeId}`,
          // eslint-disable-next-line prettier/prettier
          WebhooksService.name
        );

        await this.createAuditLog(
          esignDocument.document.id,
          event,
          'INFO',
          `Envelope completed: ${envelopeSummary.status || 'No status provided'}`,
          envelopeSummary,
        );

        await this.documentSignersService.recipientCompleted(
          esignDocument,
          envelopeSummary,
        );
        break;

      default:
        this.logger.log(
          `Unhandled event type: ${event}`,
          // eslint-disable-next-line prettier/prettier
          WebhooksService.name
        );
    }
  }

  private async createAuditLog(
    documentId: string | null,
    event: string,
    level: string,
    message: string,
    metadata: any,
  ): Promise<void> {
    const auditLog = this.auditLogRepository.create({
      tableName: 'esign_documents',
      tablePrimaryId: documentId || 'UNKNOWN',
      action: event,
      changeSummary: `[${level}] ${message}`,
      oldDataJson: '',
      newDataJson: JSON.stringify(metadata),
      createdBy: 'SYSTEM',
    });

    await this.auditLogRepository.save(auditLog);
  }
}
