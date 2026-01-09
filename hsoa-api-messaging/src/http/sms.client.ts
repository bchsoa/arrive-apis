import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { SmsOperations } from '../api/sms/sms.operations';
import { SendSmsRequest } from '../api/sms/input/send.sms.request';
import { SendSmsResponse } from '../api/sms/output/send.sms.response';
import { SendSmsTemplateRequest } from '../api/sms/input/send.sms-template.request';
import { ConfigService } from '@hsoa/hsoa-library-config';

@Injectable()
export class SmsClient extends SmsOperations {
  private readonly serviceUrl: string;
  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {
    super();
    this.serviceUrl = this.config.getServiceUrl('messaging');
  }

  async sendSms(request: SendSmsRequest): Promise<SendSmsResponse> {
    const response = await firstValueFrom(
      this.http.post<void>(`${this.serviceUrl}/api/v1/messaging/sms`, request),
    );

    const result = new SendSmsResponse();
    result.status = response.status;
    return result;
  }

  async sendSmsTemplate(
    request: SendSmsTemplateRequest,
  ): Promise<SendSmsResponse> {
    const response = await firstValueFrom(
      this.http.post<void>(
        `${this.serviceUrl}/api/v1/messaging/sms-template/`,
        request,
      ),
    );

    const result = new SendSmsResponse();
    result.status = response.status;
    return result;
  }
}
