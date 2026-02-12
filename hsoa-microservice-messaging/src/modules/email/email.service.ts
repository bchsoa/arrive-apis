import { Inject, Injectable } from '@nestjs/common';
import {
  SendEmailRequest,
  SendEmailResponse,
  SendTemplatedEmailRequest,
} from '@hsoa/hsoa-api-messaging';
import {
  ConfigService,
  SendGridConfig,
  SmtpConfig,
} from '@hsoa/hsoa-library-config';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import type { EmailSenderService } from './email-sender.service';
import { EMAIL_SENDER_SERVICE_INJECTION_TOKEN } from './email-sender.provider';
import { EmailTemplateService } from './email-template.service';

@Injectable()
export class EmailService {
  constructor(
    private readonly configService: ConfigService,
    private readonly logger: LoggerService,
    @Inject(EMAIL_SENDER_SERVICE_INJECTION_TOKEN)
    private readonly emailSenderService: EmailSenderService,
    private readonly emailTemplateService: EmailTemplateService,
  ) {
    // pre-load config
    configService.getEmailConfig('microservice-messaging');
  }

  async sendEmail(request: SendEmailRequest): Promise<SendEmailResponse> {
    return await this.emailSenderService.sendEmail(request);
  }

  async sendTemplatedEmail(
    request: SendTemplatedEmailRequest,
  ): Promise<SendEmailResponse> {
    this.emailTemplateService.validateTemplatePayload(
      request.template,
      request.data,
    );
    const sendGridConfig = this.configService.getEmailConfig('arrive') as
      | SendGridConfig
      | SmtpConfig;
    let senderFirstName = sendGridConfig.senderFirstName ?? 'Arrive';
    let senderLastName = sendGridConfig.senderLastName ?? 'App';

    const shallowRequestData = { ...request.data };
    if (this.emailTemplateService.isSentAsAgent(request.template)) {
      senderFirstName = request.data!['agentFirstName'];
      senderLastName = request.data!['agentLastName'];
      shallowRequestData['replyTo'] = request.data!['agentEmail'];
    }
    shallowRequestData['footerDisclosure'] =
      this.emailTemplateService.getFooterDisclosure(shallowRequestData['url']);

    const sendPayload: SendTemplatedEmailRequest = {
      template: request.template,
      recipient: request.recipient,
      sender: request.sender ?? {
        firstName: senderFirstName,
        lastName: senderLastName,
        emailAddress: sendGridConfig.senderEmail ?? '',
      },
      data: shallowRequestData,
    };

    return await this.emailSenderService.sendTemplatedEmail(sendPayload);
  }
}
