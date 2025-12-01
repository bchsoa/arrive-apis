import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DocumentTemplatesController } from './document-templates.controller';
import { DocumentTemplateEntity } from './entities/document-template.entity';
import { DocumentTemplatesService } from './document-templates.service';

@Module({
  imports: [TypeOrmModule.forFeature([DocumentTemplateEntity])],
  controllers: [DocumentTemplatesController],
  providers: [DocumentTemplatesService],
})
export class DocumentTemplatesModule {}
