import { SendgridEmailService } from './sendgrid.email.service';

export class EmailFactory {
  getMessageService(): SendgridEmailService | null | undefined {
    const emailProvider: string | undefined = process.env.EMAIL_PROVIDER;
    switch (emailProvider?.toLocaleLowerCase()) {
      case 'sendgrid':
        return new SendgridEmailService();
      default:
        return null;
    }
  }
}
