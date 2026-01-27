import { SendEmailRequest } from './input/send.email.request';
import { SendEmailResponse } from './output/send.email.response';
import { SendTemplatedEmailRequest } from './input/send.email-template.request';

export abstract class EmailOperations {
  abstract sendEmail(request: SendEmailRequest): Promise<SendEmailResponse>;
  abstract sendTemplatedEmail(
    request: SendTemplatedEmailRequest,
  ): Promise<SendEmailResponse>;
}
