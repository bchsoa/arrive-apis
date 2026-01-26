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
  HttpException,
  Post,
  Headers,
  Req,
} from '@nestjs/common';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import { Request } from 'express';
import { AxiosError } from 'axios';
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
    this.logger.log('📨 Webhook Received', WebhookController.name);
    this.logger.log(`Event: ${payload.event}`, WebhookController.name);
    this.logger.log(
      `Envelope ID: ${payload.data?.envelopeSummary?.envelopeId}`,
      WebhookController.name,
    );
    this.logger.log(
      `Status: ${payload.data?.envelopeSummary?.status}`,
      WebhookController.name,
    );
    this.logger.log(
      `Retry Count: ${payload.retryCount}`,
      WebhookController.name,
    );

    // Validate HMAC signature using raw body
    const rawBody = req.rawBody?.toString('utf8') || '';
    this.webhookvalidator.validateSignature(rawBody, signature);

    try {
      await this.webhookClient.processDocusignWebhook(payload);
      await this.phmLambdaClient.fetchAndSendToPhmLambda(
        payload.data.envelopeSummary.envelopeId,
      );
    } catch (error: any) {
      // If the microservice returns an HTTP error, re-throw it with the same status code
      if (error instanceof AxiosError && error.response) {
        const status = error.response.status;
        const message = (error.response.data?.message ||
          error.message) as string;
        this.logger.error(
          `Microservice returned ${status}: ${message}`,
          error instanceof Error ? error.stack : String(error),
          WebhookController.name,
        );
        throw new HttpException(message, status);
      }
      // Re-throw any other errors
      throw error;
    }

    return {
      status: 'accepted',
      envelopeId: payload.data?.envelopeSummary.envelopeId,
      event: payload.event,
      receievedAt: new Date().toISOString(),
    };
  }
}
