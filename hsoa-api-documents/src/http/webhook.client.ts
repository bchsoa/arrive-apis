import { ConfigService } from '@hsoa/hsoa-library-config';
import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { firstValueFrom } from 'rxjs';
import { ProcessDocusignWebhookRequest } from 'src/api/webhooks/input/process.docusign-webhook.request';
import { WebhookOperations } from 'src/api/webhooks/webhook.operations';

@Injectable()
export class WebhookClient extends WebhookOperations {
  private readonly serviceUrl: string;

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {
    super();
    this.serviceUrl = this.config.getServiceUrl('documents');
  }

  async processDocusignWebhook(
    payload: ProcessDocusignWebhookRequest,
  ): Promise<void> {
    await firstValueFrom(
      this.http.post<void>(
        `${this.serviceUrl}/api/v1/webhooks/docusign`,
        payload,
      ),
    );
  }
}
