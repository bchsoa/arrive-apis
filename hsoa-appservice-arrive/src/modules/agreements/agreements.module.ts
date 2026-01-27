import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@hsoa/hsoa-library-config';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { AgreementService } from './agreement.service';
import { AgreementController } from './agreement.controller';
import { DocusignService } from '../esign/services/docusign.service';
import { DocusignTemplateService } from '../esign/services/template.service';
import { OptionalJwtAuthGuard } from '../../guards/optional-jwt-auth.guard';
import { BrokerageApiModule } from '@hsoa/hsoa-api-brokerage';
import { AuthApiModule } from '@hsoa/hsoa-api-auth';
import { MessagingApiModule } from '@hsoa/hsoa-api-messaging';
import { DocumentsApiModule } from '@hsoa/hsoa-api-documents';
import {
  AuthContextService,
  AuthContextInterceptor,
  AuthModule,
} from '@hsoa/hsoa-library-auth';
import { LoggingModule } from '@hsoa/hsoa-library-logging';
import { PhmLambdaClient } from '../../clients/phm-lambda.client';

@Module({
  imports: [
    HttpModule,
    ConfigModule,
    LoggingModule,
    BrokerageApiModule,
    AuthApiModule,
    AuthModule,
    MessagingApiModule,
    DocumentsApiModule,
  ],
  controllers: [AgreementController],
  providers: [
    AgreementService,
    DocusignService,
    DocusignTemplateService,
    PhmLambdaClient,
    OptionalJwtAuthGuard,
    AuthContextService,
    {
      provide: APP_INTERCEPTOR,
      useClass: AuthContextInterceptor,
    },
  ],
  exports: [DocusignService, DocusignTemplateService],
})
export class AgreementsModule {}
