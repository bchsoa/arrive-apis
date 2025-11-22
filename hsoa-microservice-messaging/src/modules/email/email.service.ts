import { Injectable } from '@nestjs/common';
import { EmailFactory } from './email.factory';
import {
  SendEmailRequest,
  SendEmailResponse,
  SendEmailTemplateRequest,
} from '@hsoa/hsoa-api-messaging';

@Injectable()
export class EmailService {
  async sendEmail(request: SendEmailRequest): Promise<SendEmailResponse> {
    const factory = new EmailFactory();
    const emailSendingService = factory.getMessageService();
    if (!emailSendingService) {
      throw new Error('Email service not available');
    }

    return await emailSendingService.sendEmail(request);
  }

  async sendEmailTemplate(
    request: SendEmailTemplateRequest,
  ): Promise<SendEmailResponse> {
    const factory = new EmailFactory();
    const emailSendingService = factory.getMessageService();
    if (!emailSendingService) {
      throw new Error('Email service not available');
    }

    let bodyText: string = '';
    let bodyHtml: string = '';
    let subject: string = '';
    let replyTo: string = process.env.SENDGRID_REPLYTO_EMAIL ?? '';
    let messageCategories = '';
    switch (request.template) {
      case 'BUYER_ARRIVE_APP_LINK':
        if (!request.data) {
          throw new Error(`Payload data not provided`);
        }
        if (!request.data['url']) {
          throw new Error(`url missing from payload data`);
        }

        if (request.sender && request.sender.emailAddress) {
          replyTo = request.sender.emailAddress;
        }

        const arriveUrl = request.data['url'] ?? '';
        subject = 'Welcome to Arrive';
        bodyText = `Welcome to Arrive ${request.recipient.firstName}! Please click the link to access your account: ${arriveUrl}`;
        bodyHtml = `<table width="100%" border="0" cellspacing="0" cellpadding="0"><tr><td align="center"><table align="center" width="600" border="0" cellspacing="0" cellpadding="0" style="margin: 0 auto;"><tr><td><h1>Welcome to Arrive ${request.recipient.firstName}!</h1><p>To access your account, please click the link below:</p><p><a href="${arriveUrl}">Click Here to Access Your Account</a></p></td></tr></table></td></tr></table>`;
        messageCategories = request.template + ';Buyer';
        break;
      default:
        throw new Error(`Unsupported message type: ${request.template}`);
    }

    const sendPayload: SendEmailRequest = {
      to: request.recipient.emailAddress,
      replyTo: replyTo,
      subject: subject,
      text: bodyText,
      html: bodyHtml,
      messageCategories: messageCategories,
      partyId: request.recipient.partyId,
      disableClickTracking: true,
    };
    return await this.sendEmail(sendPayload);
  }
}
