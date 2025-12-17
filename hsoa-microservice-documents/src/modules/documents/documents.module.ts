import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { DocumentsService } from './documents.service';
import { DocumentsController } from './documents.controller';
import { DocumentEntity } from './entities/document.entity';
import { BrokerageTransactionClient } from '@hsoa/hsoa-api-brokerage';
import { StorageService } from '@hsoa/hsoa-library-storage';
import { EsignDocumentsService } from '../esign-documents/esign-documents.service';
import { EsignDocumentEntity } from '../esign-documents/entities/esign-document.entity';
import { DocumentStorageService } from '../document-storage/document-storage.service';
import { DocumentStorageEntity } from '../document-storage/entities/document-storage.entity';
import { DocumentTypesService } from '../document-types/document-types.service';
import { DocumentTemplatesService } from '../document-templates/document-templates.service';
import { DocumentTypeEntity } from '../document-types/entities/document-type.entity';
import { DocumentTemplateEntity } from '../document-templates/entities/document-template.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      DocumentEntity,
      DocumentTypeEntity,
      DocumentTemplateEntity,
      EsignDocumentEntity,
      DocumentStorageEntity,
    ]),
    HttpModule,
    ConfigModule,
  ],
  controllers: [DocumentsController],
  providers: [
    DocumentsService,
    DocumentTypesService,
    DocumentTemplatesService,
    BrokerageTransactionClient,
    EsignDocumentsService,
    DocumentStorageService,
    StorageService,
  ],
  exports: [DocumentsService],
})
export class DocumentsModule {}
