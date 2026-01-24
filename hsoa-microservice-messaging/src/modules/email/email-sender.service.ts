import {
  SendEmailRequest,
  SendEmailResponse,
  SendEmailTemplateRequest,
} from '@hsoa/hsoa-api-messaging';

export interface EmailSenderService {
  sendEmail(payload: SendEmailRequest): Promise<SendEmailResponse>;
  sendTemplatedEmail(
    payload: SendEmailTemplateRequest,
  ): Promise<SendEmailResponse>;
}
