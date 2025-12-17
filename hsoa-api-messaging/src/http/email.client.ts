import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { EmailOperations } from '../api/email/email.operations';
import { SendEmailRequest } from '../api/email/input/send.email.request';
import { SendEmailResponse } from '../api/email/output/send.email.response';
import { SendEmailTemplateRequest } from '../api/email/input/send.email-template.request';
import { ConfigService } from '@hsoa/hsoa-library-config';

@Injectable()
export class EmailClient extends EmailOperations {
  private readonly serviceUrl: string;
  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {
    super();
    this.serviceUrl = this.config.getServiceUrl('messaging');
  }

  async sendEmail(request: SendEmailRequest): Promise<SendEmailResponse> {
    const response = await firstValueFrom(
      this.http.post<void>(
        `${this.serviceUrl}/api/v1/messaging/email`,
        request,
      ),
    );

    const location = response.headers['location'] as string | undefined;
    if (!location) {
      throw new Error('Missing Location header in response');
    }

    const result = new SendEmailResponse();
    result.status = response.status;
    return result;
  }

  async sendEmailTemplate(
    request: SendEmailTemplateRequest,
  ): Promise<SendEmailResponse> {
    const response = await firstValueFrom(
      this.http.post<void>(
        `${this.serviceUrl}/api/v1/messaging/email-template`,
        request,
      ),
    );

    const location = response.headers['location'] as string | undefined;
    if (!location) {
      throw new InternalServerErrorException(
        'Missing Location header in response',
      );
    }

    const result = new SendEmailResponse();
    result.status = response.status;
    return result;
  }
}
