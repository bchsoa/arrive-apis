/**
 * Receives webhooks from DocuSign and forwards to document microservice
 * This is a thin receiver - all business logic lives in the document microservice
 */
import * as common from '@nestjs/common';
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Logger,
  Post,
  Headers,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import { WebhookValidatorService } from '../services/webhook-validator.service';
import {
  WebhookClient,
  ProcessDocusignWebhookRequest,
} from '@hsoa/hsoa-api-documents';

@Controller('webhooks/esign')
export class WebhookController {
  private readonly logger = new Logger(WebhookController.name);

  constructor(
    private readonly webhookvalidator: WebhookValidatorService,
    private readonly webhookClient: WebhookClient,
  ) {}

  /**
   * Recieves webhook from DocuSign
   * DocuSign expects 200 within 100ms
   * If error is returned, DocuSign retries ( can cause duplicates)
   */
  @Post()
  @HttpCode(HttpStatus.OK)
  async handleWebhook(
    @Req() req: common.RawBodyRequest<Request>,
    @Body() payload: ProcessDocusignWebhookRequest,
    @Headers('x-docusign-signature-1') signature: string,
  ) {
    this.logger.log('========================================');
    this.logger.log('📨 Webhook Received');
    this.logger.log('========================================');
    this.logger.log(`Event: ${payload.event}`);
    this.logger.log(
      `Envelope ID: ${payload.data?.envelopeSummary?.envelopeId}`,
    );
    this.logger.log(`Status: ${payload.data?.envelopeSummary?.status}`);
    this.logger.log(`Retry Count: ${payload.retryCount}`);

    // Validate HMAC signature using raw body
    const rawBody = req.rawBody?.toString('utf8') || '';
    this.webhookvalidator.validateSignature(rawBody, signature);

    await this.webhookClient.processDocusignWebhook(payload);

    return {
      status: 'accepted',
      envelopeId: payload.data?.envelopeSummary.envelopeId,
      event: payload.event,
      receievedAt: new Date().toISOString(),
    };
  }
}
