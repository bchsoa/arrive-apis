import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DocumentTemplatesController } from './document-templates.controller';
import { DocumentTemplateEntity } from './entities/document-template.entity';
import { DocumentTypeEntity } from '../document-types/entities/document-type.entity';
import { DocumentTemplatesService } from './document-templates.service';
import { DocumentTemplateConverter } from './converters/document-template.converter';

@Module({
  imports: [
    TypeOrmModule.forFeature([DocumentTemplateEntity, DocumentTypeEntity]),
  ],
  controllers: [DocumentTemplatesController],
  providers: [DocumentTemplatesService, DocumentTemplateConverter],
  exports: [DocumentTemplatesService],
})
export class DocumentTemplatesModule {}
