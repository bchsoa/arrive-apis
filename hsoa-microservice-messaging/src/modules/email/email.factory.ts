import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { SendgridEmailService } from './sendgrid.email.service';

@Injectable()
export class EmailFactory {
  constructor(private readonly configService: ConfigService) {}

  getMessageService(): SendgridEmailService {
    const emailProvider = process.env.EMAIL_PROVIDER;
    switch (emailProvider?.toLocaleLowerCase()) {
      case 'sendgrid':
        return new SendgridEmailService(this.configService);
      default:
        throw new InternalServerErrorException(
          `Unsupported email provider: "${emailProvider}"`,
        );
    }
  }
}
