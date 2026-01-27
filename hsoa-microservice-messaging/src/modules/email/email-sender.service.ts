import {
  SendEmailRequest,
  SendEmailResponse,
  SendTemplatedEmailRequest,
} from '@hsoa/hsoa-api-messaging';

export interface EmailSenderService {
  sendEmail(payload: SendEmailRequest): Promise<SendEmailResponse>;
  sendTemplatedEmail(
    payload: SendTemplatedEmailRequest,
  ): Promise<SendEmailResponse>;
}
