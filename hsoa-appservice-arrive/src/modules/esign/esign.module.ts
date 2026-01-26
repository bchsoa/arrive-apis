import { WebhookController } from './controllers/webhook.controller';
import { WebhookValidatorService } from './services/webhook-validator.service';
import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@hsoa/hsoa-library-config';
import { LoggingModule } from '@hsoa/hsoa-library-logging';
import { DocumentsApiModule } from '@hsoa/hsoa-api-documents';
import { PhmLambdaClient } from '../../clients/phm-lambda.client';
import { DocusignService } from '../esign/services/docusign.service';
import { BrokerageApiModule } from '@hsoa/hsoa-api-brokerage';
import { AuthApiModule } from '@hsoa/hsoa-api-auth';

@Module({
  imports: [
    HttpModule,
    ConfigModule,
    LoggingModule,
    AuthApiModule,
    DocumentsApiModule,
    BrokerageApiModule,
  ],
  controllers: [WebhookController],
  providers: [WebhookValidatorService, DocusignService, PhmLambdaClient],
  exports: [WebhookValidatorService, DocusignService],
})
export class EsignModule {}
