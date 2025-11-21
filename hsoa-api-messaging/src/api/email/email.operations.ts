import { SendEmailRequest } from './input/send.email.request';
import { SendEmailResponse } from './output/send.email.response';
import { SendEmailTemplateRequest } from './input/send.email-template.request';

export abstract class EmailOperations {
  abstract sendEmail(request: SendEmailRequest): Promise<SendEmailResponse>;
  abstract sendEmailTemplate(
    request: SendEmailTemplateRequest,
  ): Promise<SendEmailResponse>;
}
