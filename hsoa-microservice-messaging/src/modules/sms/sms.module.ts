import { InternalServerErrorException, Module } from '@nestjs/common';
import { SmsController } from './sms.controller';
import { SmsService } from './sms.service';
import { ConfigService, SMSProvider } from '@hsoa/hsoa-library-config';
import { ModuleRef } from '@nestjs/core';
import { TwilioSenderService } from './twilio.sms.service';
import { SmsSenderService } from './sms-sender.service';
import { LoggerService } from '@hsoa/hsoa-library-logging';

export const smsSenderServiceProvider = {
  provide: 'SmsSenderService',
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

@Module({
  controllers: [SmsController],
  providers: [SmsService, smsSenderServiceProvider],
})
export class SmsModule {}
