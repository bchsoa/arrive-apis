import { BadRequestException, Injectable } from '@nestjs/common';
import { EmailFactory } from './email.factory';
import {
  SendEmailRequest,
  SendEmailResponse,
  SendEmailTemplateRequest,
} from '@hsoa/hsoa-api-messaging';

@Injectable()
export class EmailService {
  constructor(private readonly emailFactory: EmailFactory) {}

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
    switch (request.template) {
      case 'BUYER_ARRIVE_APP_LINK':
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
        break;
      default:
        throw new BadRequestException(
          `Unsupported message type: ${request.template}`,
        );
    }

    const sendPayload: SendEmailTemplateRequest = {
      template: request.template,
      recipient: request.recipient,
      sender: request.sender,
      data: request.data,
    };
    return await this.sendTemplatedEmail(sendPayload);
  }

  async sendEmailNoTemplate(
    request: SendEmailTemplateRequest,
  ): Promise<SendEmailResponse> {
    let bodyText: string = '';
    let bodyHtml: string = '';
    let subject: string = '';
    let replyTo: string = process.env.SENDGRID_REPLYTO_EMAIL ?? '';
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
