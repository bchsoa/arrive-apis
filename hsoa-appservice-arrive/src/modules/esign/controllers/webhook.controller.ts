/**
 * Receives webhooks from DocuSign and forwards to document microservice
 * This is a thin receiver - all business logic lives in the document microservice
 */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
import * as common from '@nestjs/common';
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Headers,
  Req,
} from '@nestjs/common';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import { Request } from 'express';
import { withMicroserviceErrorHandling } from '@hsoa/hsoa-library-commons';
import { WebhookValidatorService } from '../services/webhook-validator.service';
import {
  WebhookClient,
  ProcessDocusignWebhookRequest,
} from '@hsoa/hsoa-api-documents';
import { PhmLambdaClient } from '../../../clients/phm-lambda.client';

@Controller('webhooks/esign')
export class WebhookController {
  constructor(
    private readonly webhookvalidator: WebhookValidatorService,
    private readonly webhookClient: WebhookClient,
    private readonly logger: LoggerService,
    private readonly phmLambdaClient: PhmLambdaClient,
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
    this.logger.info('📨 Webhook Received', WebhookController.name);
    this.logger.info(`Event: ${payload.event}`, WebhookController.name);
    this.logger.info(
      `Envelope ID: ${payload.data?.envelopeSummary?.envelopeId}`,
      WebhookController.name,
    );
    this.logger.info(
      `Status: ${payload.data?.envelopeSummary?.status}`,
      WebhookController.name,
    );
    this.logger.info(
      `Retry Count: ${payload.retryCount}`,
      WebhookController.name,
    );

    // Validate HMAC signature using raw body
    const rawBody = req.rawBody?.toString('utf8') || '';
    this.webhookvalidator.validateSignature(rawBody, signature);

    await withMicroserviceErrorHandling(
      () => this.webhookClient.processDocusignWebhook(payload),
      `Failed to process DocuSign webhook for envelope ${payload.data?.envelopeSummary?.envelopeId}`,
      this.logger,
      WebhookController.name,
    );

    await this.phmLambdaClient.fetchAndSendToPhmLambda(
      payload.data.envelopeSummary.envelopeId,
    );

    return {
      status: 'accepted',
      envelopeId: payload.data?.envelopeSummary.envelopeId,
      event: payload.event,
      receievedAt: new Date().toISOString(),
    };
  }
}
