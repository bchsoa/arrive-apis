import { ProcessDocusignWebhookRequest } from '@hsoa/hsoa-api-documents';
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Logger,
  Post,
} from '@nestjs/common';
import { WebhooksService } from './webhooks.service';

@Controller('api/v1/webhooks')
export class WebhooksController {
  private readonly logger = new Logger(WebhooksController.name);

  constructor(private readonly webhooksService: WebhooksService) {}

  @Post('docusign')
  @HttpCode(HttpStatus.OK)
  async processDocusignWebhook(
    @Body() request: ProcessDocusignWebhookRequest,
  ): Promise<void> {
    this.logger.log(`Processing DocuSign webhook: ${request.event}`);
    await this.webhooksService.processDocusignWebhook(request);
    this.logger.log(`Successfully processed webhook: ${request.event}`);
  }
}
