import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@hsoa/hsoa-library-config';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { AgreementService } from './agreement.service';
import { AgreementController } from './agreement.controller';
import { OptionalJwtAuthGuard } from '../../guards/optional-jwt-auth.guard';
import { BrokerageApiModule } from '@hsoa/hsoa-api-brokerage';
import { AuthApiModule } from '@hsoa/hsoa-api-auth';
import { MessagingApiModule } from '@hsoa/hsoa-api-messaging';
import { DocumentsApiModule } from '@hsoa/hsoa-api-documents';
import { AuthContextInterceptor, AuthModule } from '@hsoa/hsoa-library-auth';
import { LoggingModule } from '@hsoa/hsoa-library-logging';
import { PhmLambdaClient } from '../../clients/phm-lambda.client';
import { EsignModule } from '../esign/esign.module';
import { AgreementResponseConverter } from './converters/agreement-response.converter';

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
    EsignModule,
  ],
  controllers: [AgreementController],
  providers: [
    AgreementService,
    AgreementResponseConverter,
    PhmLambdaClient,
    OptionalJwtAuthGuard,

    {
      provide: APP_INTERCEPTOR,
      useClass: AuthContextInterceptor,
    },
  ],
  exports: [],
})
export class AgreementsModule {}
