import { InternalServerErrorException, Provider } from '@nestjs/common';
import { ConfigService, EmailProvider } from '@hsoa/hsoa-library-config';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import { ModuleRef } from '@nestjs/core';
import { EmailSenderService } from './email-sender.service';
import { SendgridEmailSenderService } from './sendgrid.email.service';
import { SmtpEmailSenderService } from './smtp.email.service';
import { EmailService } from './email.service';

export const EMAIL_SENDER_SERVICE_INJECTION_TOKEN = 'EMAIL_SENDER_SERVICE';

export const emailSenderServiceProvider: Provider = {
  provide: EMAIL_SENDER_SERVICE_INJECTION_TOKEN,
  inject: [ConfigService, LoggerService, ModuleRef],
  useFactory(
    configService: ConfigService,
    logger: LoggerService,
    moduleRef: ModuleRef,
  ): EmailSenderService | Promise<EmailSenderService> {
    const provider = configService
      .getEmailConfig('messaging')
      .provider.toLocaleLowerCase();

    switch (provider) {
      case EmailProvider.SENDGRID.valueOf():
        return moduleRef.create(SendgridEmailSenderService);
      case EmailProvider.SMTP.valueOf():
        return moduleRef.create(SmtpEmailSenderService);
      default:
        logger.error(
          `Unsupported email provider: "${provider}"`,
          undefined,
          EmailService.name,
        );
        throw new InternalServerErrorException(
          `Unsupported email provider: "${provider}"`,
        );
    }
  },
};
