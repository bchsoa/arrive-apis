import esignConfig from 'src/config/esign.config';
import { WebhookController } from './controllers/webhook.controller';
import { WebhookValidatorService } from './services/webhook-validator.service';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DocumentsApiModule } from '@hsoa/hsoa-api-documents';

@Module({
  imports: [ConfigModule.forFeature(esignConfig), DocumentsApiModule],
  controllers: [WebhookController],
  providers: [WebhookValidatorService],
  exports: [WebhookValidatorService],
})
export class EsignModule {}
