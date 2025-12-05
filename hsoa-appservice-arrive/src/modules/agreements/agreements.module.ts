import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { AgreementService } from './agreement.service';
import { AgreementController } from './agreement.controller';
import { DocusignService } from '../esign/services/docusign.service';
import { DocusignTemplateService } from '../esign/services/template.service';
import { OptionalJwtAuthGuard } from '../../guards/optional-jwt-auth.guard';
import esignConfig from '../../config/esign.config';
import { BrokerageApiModule } from '@hsoa/hsoa-api-brokerage';
import { AuthApiModule } from '@hsoa/hsoa-api-auth';
import { MessagingApiModule } from '@hsoa/hsoa-api-messaging';
import { DocumentsApiModule } from '@hsoa/hsoa-api-documents';
import {
  AuthContextService,
  AuthContextInterceptor,
  AuthModule,
} from '@hsoa/hsoa-library-auth';

@Module({
  imports: [
    ConfigModule.forFeature(esignConfig),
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
