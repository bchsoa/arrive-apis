import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@hsoa/hsoa-library-config';
import { AuditLogClient } from './http/audit-log.client';
import { DocumentClient } from './http/document.client';
import { DocumentSignerClient } from './http/document-signer.client';
import { DocumentStorageClient } from './http/document-storage.client';
import { DocumentTemplateClient } from './http/document-template.client';
import { DocumentTypeClient } from './http/document-type.client';
import { EsignDocumentClient } from './http/esign-document.client';
import { WebhookClient } from './http/webhook.client';

@Module({
  imports: [HttpModule, ConfigModule],
  controllers: [],
  providers: [
    AuditLogClient,
    DocumentClient,
    DocumentSignerClient,
    DocumentStorageClient,
    DocumentTemplateClient,
    DocumentTypeClient,
    EsignDocumentClient,
    WebhookClient,
  ],
  exports: [
    AuditLogClient,
    DocumentClient,
    DocumentSignerClient,
    DocumentStorageClient,
    DocumentTemplateClient,
    DocumentTypeClient,
    EsignDocumentClient,
    WebhookClient,
  ],
})
export class DocumentsApiModule {}
