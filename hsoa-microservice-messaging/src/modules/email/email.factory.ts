import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import { SendgridEmailService } from './sendgrid.email.service';

@Injectable()
export class EmailFactory {
  constructor(
    private readonly configService: ConfigService,
    private readonly logger: LoggerService,
  ) {}

  getMessageService(): SendgridEmailService {
    const emailProvider = process.env.EMAIL_PROVIDER;
    switch (emailProvider?.toLocaleLowerCase()) {
      case 'sendgrid':
        return new SendgridEmailService(this.configService, this.logger);
      default:
        throw new InternalServerErrorException(
          `Unsupported email provider: "${emailProvider}"`,
        );
    }
  }
}
