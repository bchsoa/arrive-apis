import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DocumentTemplatesController } from './document-templates.controller';
import { DocumentTemplateEntity } from './entities/document-template.entity';
import { DocumentTypeEntity } from '../document-types/entities/document-type.entity';
import { DocumentTemplatesService } from './document-templates.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([DocumentTemplateEntity, DocumentTypeEntity]),
  ],
  controllers: [DocumentTemplatesController],
  providers: [DocumentTemplatesService],
  exports: [DocumentTemplatesService],
})
export class DocumentTemplatesModule {}
