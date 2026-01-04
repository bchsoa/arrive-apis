import { WebhookController } from './controllers/webhook.controller';
import { WebhookValidatorService } from './services/webhook-validator.service';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@hsoa/hsoa-library-config';
import { LoggingModule } from '@hsoa/hsoa-library-logging';
import { DocumentsApiModule } from '@hsoa/hsoa-api-documents';

@Module({
  imports: [ConfigModule, LoggingModule, DocumentsApiModule],
  controllers: [WebhookController],
  providers: [WebhookValidatorService],
  exports: [WebhookValidatorService],
})
export class EsignModule {}
