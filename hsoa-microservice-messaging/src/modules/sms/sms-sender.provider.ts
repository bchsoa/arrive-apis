import { ConfigService, SMSProvider } from '@hsoa/hsoa-library-config';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import { ModuleRef } from '@nestjs/core';
import { SmsSenderService } from './sms-sender.service';
import { TwilioSenderService } from './twilio.sms.service';
import { SmsService } from '@hsoa/hsoa-api-messaging';
import { InternalServerErrorException, Provider } from '@nestjs/common';

export const SMS_SENDER_SERVICE_INJECTION_TOKEN = 'SMS_SENDER_SERVICE';

export const smsSenderServiceProvider: Provider = {
  provide: SMS_SENDER_SERVICE_INJECTION_TOKEN,
  inject: [ConfigService, LoggerService, ModuleRef],
  useFactory: (
    configService: ConfigService,
    logger: LoggerService,
    moduleRef: ModuleRef,
  ): SmsSenderService | Promise<SmsSenderService> => {
    const provider = configService
      .getSMSConfig('messaging')
      .provider.toLocaleLowerCase();

    switch (provider) {
      case SMSProvider.TWILIO.valueOf():
        return moduleRef.create(TwilioSenderService);
      default:
        logger.error(
          `Unsupported SMS provider: "${provider}"`,
          undefined,
          SmsService.name,
        );
        throw new InternalServerErrorException(
          `Unsupported SMS provider: "${provider}"`,
        );
    }
  },
};
