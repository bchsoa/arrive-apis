import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EsignDocumentsService } from './esign-documents.service';
import { EsignDocumentsController } from './esign-documents.controller';
import { EsignDocumentEntity } from './entities/esign-document.entity';
import { DocumentEntity } from '../documents/entities/document.entity';

@Module({
  imports: [TypeOrmModule.forFeature([EsignDocumentEntity, DocumentEntity])],
  controllers: [EsignDocumentsController],
  providers: [EsignDocumentsService],
  exports: [EsignDocumentsService],
})
export class EsignDocumentsModule {}
