import { SendEmailRequest } from './input/send.email.request';
import { SendEmailResponse } from './output/send.email.response';
import { SendTemplatedEmailRequest } from './input/send.email-template.request';

export abstract class EmailService {
  abstract sendEmail(payload: SendEmailRequest): Promise<SendEmailResponse>;
  abstract sendTemplatedEmail(
    payload: SendTemplatedEmailRequest,
  ): Promise<SendEmailResponse>;
}
