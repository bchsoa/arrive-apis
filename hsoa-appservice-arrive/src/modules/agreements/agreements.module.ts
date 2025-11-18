import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AgreementService } from './agreement.service';
import { AgreementController } from './agreement.controller';
import { DocusignService } from './services/docusign.service';
import { DocusignTemplateService } from './services/docusign-template.service';
import docusignConfig from '../../config/docusign.config';

@Module({
  imports: [ConfigModule.forFeature(docusignConfig), BrokerageApiModule, AuthApiModule],
  controllers: [AgreementController],
  providers: [AgreementService, DocusignService, DocusignTemplateService],
  exports: [DocusignService, DocusignTemplateService],
})
export class AgreementsModule {}
