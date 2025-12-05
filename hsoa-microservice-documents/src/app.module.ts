import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { dataSource } from './db/data-source';
import configuration from './config/configuration';
import { WebhookModule } from './modules/webhooks/webhook.module';
import { AuditLogsModule } from './modules/audit-logs/audit-logs.module';
import { DocumentSignersModule } from './modules/document-signers/document-signers.module';
import { DocumentStorageModule } from './modules/document-storage/document-storage.module';
import { DocumentTemplatesModule } from './modules/document-templates/document-templates.module';
import { DocumentTypesModule } from './modules/document-types/document-types.module';
import { DocumentsModule } from './modules/documents/documents.module';
import { EsignDocumentsModule } from './modules/esign-documents/esign-documents.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      load: [configuration],
      isGlobal: true,
    }),
    TypeOrmModule.forRoot(dataSource.options),
    AuditLogsModule,
    DocumentSignersModule,
    DocumentStorageModule,
    DocumentTemplatesModule,
    DocumentTypesModule,
    DocumentsModule,
    EsignDocumentsModule,
    WebhookModule,
  ],
})
export class AppModule {}
