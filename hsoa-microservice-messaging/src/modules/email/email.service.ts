import { BadRequestException, Injectable } from '@nestjs/common';
import { EmailFactory } from './email.factory';
import {
  SendEmailRequest,
  SendEmailResponse,
  SendEmailTemplateRequest,
  EmailTemplate,
} from '@hsoa/hsoa-api-messaging';
import { ConfigService } from '@hsoa/hsoa-library-config';

@Injectable()
export class EmailService {
  constructor(
    private readonly emailFactory: EmailFactory,
    private readonly configService: ConfigService,
  ) {}

  async sendEmail(request: SendEmailRequest): Promise<SendEmailResponse> {
    const factoryService = this.emailFactory.getMessageService();
    return await factoryService.sendEmail(request);
  }

  async sendTemplatedEmail(
    request: SendEmailTemplateRequest,
  ): Promise<SendEmailResponse> {
    const factoryService = this.emailFactory.getMessageService();
    return await factoryService.sendTemplatedEmail(request);
  }

  async sendEmailTemplate(
    request: SendEmailTemplateRequest,
  ): Promise<SendEmailResponse> {
    this.validateTemplatePayload(request.template, request.data);
    const sendGridConfig = this.configService.getSendGridConfig('arrive');
    const sendPayload: SendEmailTemplateRequest = {
      template: request.template,
      recipient: request.recipient,
      sender: request.sender ?? {
        firstName: sendGridConfig.senderFirstName ?? 'Arrive',
        lastName: sendGridConfig.senderLastName ?? 'App',
        emailAddress: sendGridConfig.senderEmail ?? '',
      },
      data: request.data,
    };
    return await this.sendTemplatedEmail(sendPayload);
  }

  validateTemplatePayload(
    template: EmailTemplate,
    data: Record<string, string> | undefined,
  ): void {
    switch (template) {
      case EmailTemplate.BUYER_ARRIVE_APP_LINK:
        if (!data) {
          throw new BadRequestException({
            statusCode: 400,
            message: `Payload data not provided`,
          });
        }
        if (!data['url']) {
          throw new BadRequestException({
            statusCode: 400,
            message: `Url missing from payload data`,
          });
        }
        if (!data['agentFirstName']) {
          throw new BadRequestException({
            statusCode: 400,
            message: `Agent first name missing from payload data`,
          });
        }
        if (!data['agentLastName']) {
          throw new BadRequestException({
            statusCode: 400,
            message: `Agent last name missing from payload data`,
          });
        }
        if (!data['agentPhoneNumber']) {
          throw new BadRequestException({
            statusCode: 400,
            message: `Agent phone missing from payload data`,
          });
        }
        if (!data['agentEmail']) {
          throw new BadRequestException({
            statusCode: 400,
            message: `Agent email missing from payload data`,
          });
        }
        break;
      case EmailTemplate.BAA_COMPLETED_AGENT_EMAIL:
        if (!data) {
          throw new BadRequestException({
            statusCode: 400,
            message: `Payload data not provided`,
          });
        }
        if (!data['buyerFirstName']) {
          throw new BadRequestException({
            statusCode: 400,
            message: `Buyer first name missing from payload data`,
          });
        }
        if (!data['buyerLastName']) {
          throw new BadRequestException({
            statusCode: 400,
            message: `Buyer last name missing from payload data`,
          });
        }
        break;
      case EmailTemplate.BAA_COMPLETED_BUYER_EMAIL:
        if (!data) {
          throw new BadRequestException({
            statusCode: 400,
            message: `Payload data not provided`,
          });
        }
        if (!data['agentFirstName']) {
          throw new BadRequestException({
            statusCode: 400,
            message: `Agent first name missing from payload data`,
          });
        }
        if (!data['agentLastName']) {
          throw new BadRequestException({
            statusCode: 400,
            message: `Agent last name missing from payload data`,
          });
        }
        if (!data['agentPhoneNumber']) {
          throw new BadRequestException({
            statusCode: 400,
            message: `Agent phone missing from payload data`,
          });
        }
        if (!data['agentEmail']) {
          throw new BadRequestException({
            statusCode: 400,
            message: `Agent email missing from payload data`,
          });
        }
        break;
      default:
        throw new BadRequestException(`Unsupported message type: ${template}`);
    }
  }

  async sendEmailNoTemplate(
    request: SendEmailTemplateRequest,
  ): Promise<SendEmailResponse> {
    let bodyText: string = '';
    let bodyHtml: string = '';
    let subject: string = '';
    let replyTo: string =
      this.configService.getSendGridConfig('arrive').senderEmail ?? '';
    let messageCategories = '';

    if (!request.data) {
      throw new BadRequestException({
        statusCode: 400,
        message: `Payload data not provided`,
      });
    }
    if (!request.data['url']) {
      throw new BadRequestException({
        statusCode: 400,
        message: `Url missing from payload data`,
      });
    }
    if (request.sender && request.sender.emailAddress) {
      replyTo = request.sender.emailAddress;
    }

    const arriveUrl = request.data['url'] ?? '';
    subject = 'Welcome to Arrive';
    bodyText = `Welcome to Arrive ${request.recipient.firstName}! Please click the link to access your account: ${arriveUrl}`;
    bodyHtml = `<table width="100%" border="0" cellspacing="0" cellpadding="0"><tr><td align="center"><table align="center" width="600" border="0" cellspacing="0" cellpadding="0" style="margin: 0 auto;"><tr><td><h1>Welcome to Arrive ${request.recipient.firstName}!</h1><p>To access your account, please click the link below:</p><p><a href="${arriveUrl}">Click Here to Access Your Account</a></p></td></tr></table></td></tr></table>`;
    messageCategories = request.template;

    const sendPayload: SendEmailRequest = {
      to: request.recipient.emailAddress,
      replyTo: replyTo,
      subject: subject,
      text: bodyText,
      html: bodyHtml,
      messageCategories: messageCategories,
      partyId: request.recipient.partyId,
    };
    return await this.sendEmail(sendPayload);
  }
}
