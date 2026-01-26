import { ProcessDocusignWebhookRequest } from '@hsoa/hsoa-api-documents';
import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { WebhooksService } from './webhooks.service';
import { LoggerService } from '@hsoa/hsoa-library-logging';

@Controller('api/v1/webhooks')
export class WebhooksController {
  constructor(
    private readonly webhooksService: WebhooksService,
    private readonly logger: LoggerService,
  ) {}

  @Post('docusign')
  @HttpCode(HttpStatus.OK)
  async processDocusignWebhook(
    @Body() request: ProcessDocusignWebhookRequest,
  ): Promise<void> {
    this.logger.info(
      `Processing DocuSign webhook: ${request.event}`,
      WebhooksController.name,
    );
    await this.webhooksService.processDocusignWebhook(request);
    this.logger.info(
      `Successfully processed webhook: ${request.event}`,
      WebhooksController.name,
    );
  }
}
