import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { DocumentsService } from './documents.service';
import { DocumentsController } from './documents.controller';
import { DocumentEntity } from './entities/document.entity';
import { BrokerageApiModule } from '@hsoa/hsoa-api-brokerage';
import { EsignDocumentEntity } from '../esign-documents/entities/esign-document.entity';
import { DocumentStorageEntity } from '../document-storage/entities/document-storage.entity';
import { DocumentTypeEntity } from '../document-types/entities/document-type.entity';
import { DocumentTemplateEntity } from '../document-templates/entities/document-template.entity';
import { EsignDocumentsModule } from '../esign-documents/esign-documents.module';
import { AuthApiModule } from '@hsoa/hsoa-api-auth';
import { MessagingApiModule } from '@hsoa/hsoa-api-messaging';
import { StorageModule } from '@hsoa/hsoa-library-storage';
import { DocumentTypesModule } from '../document-types/document-types.module';
import { DocumentTemplatesModule } from '../document-templates/document-templates.module';
import { DocumentStorageModule } from '../document-storage/document-storage.module';
import { DocumentConverter } from './converters/document.converter';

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
    BrokerageApiModule,
    AuthApiModule,
    MessagingApiModule,
    StorageModule,
    EsignDocumentsModule,
    DocumentTypesModule,
    DocumentTemplatesModule,
    DocumentStorageModule,
  ],
  controllers: [DocumentsController],
  providers: [DocumentsService, DocumentConverter],
  exports: [DocumentsService],
})
export class DocumentsModule {}
