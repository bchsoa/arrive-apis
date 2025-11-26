import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DocumentTemplateService } from './document-templates.service';
import { DocumentTemplateController } from './document-templates.controller';
import { DocumentTemplateEntity } from './entities/document-template.entity';

@Module({
  imports: [TypeOrmModule.forFeature([DocumentTemplateEntity])],
  controllers: [DocumentTemplateController],
  providers: [DocumentTemplateService],
})
export class DocumentTemplatesModule {}
