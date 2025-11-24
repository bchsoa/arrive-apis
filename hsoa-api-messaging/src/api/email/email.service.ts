import { SendEmailRequest } from './input/send.email.request';
import { SendEmailResponse } from './output/send.email.response';
import { SendEmailTemplateRequest } from './input/send.email-template.request';

export abstract class EmailService {
  abstract sendEmail(payload: SendEmailRequest): Promise<SendEmailResponse>;
  abstract sendEmailTemplate(
    payload: SendEmailTemplateRequest,
  ): Promise<SendEmailResponse>;
}
