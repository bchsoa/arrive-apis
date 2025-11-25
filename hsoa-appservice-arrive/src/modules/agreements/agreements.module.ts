import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AgreementService } from './agreement.service';
import { AgreementController } from './agreement.controller';
import { DocusignService } from './services/docusign.service';
import { DocusignTemplateService } from './services/docusign-template.service';
import { OptionalJwtAuthGuard } from '../../guards/optional-jwt-auth.guard';
import docusignConfig from '../../config/docusign.config';
import { BrokerageApiModule } from '@hsoa/hsoa-api-brokerage';
import { AuthApiModule } from '@hsoa/hsoa-api-auth';
import { MessagingApiModule } from '@hsoa/hsoa-api-messaging';

@Module({
  imports: [
    ConfigModule.forFeature(docusignConfig),
    BrokerageApiModule,
    AuthApiModule,
    MessagingApiModule,
  ],
  controllers: [AgreementController],
  providers: [
    AgreementService,
    DocusignService,
    DocusignTemplateService,
    OptionalJwtAuthGuard,
  ],
  exports: [DocusignService, DocusignTemplateService],
})
export class AgreementsModule {}
