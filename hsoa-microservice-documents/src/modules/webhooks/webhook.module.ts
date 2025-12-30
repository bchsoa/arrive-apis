import { TypeOrmModule } from '@nestjs/typeorm';
import { EsignDocumentEntity } from '../esign-documents/entities/esign-document.entity';
import { AuditLogEntity } from '../audit-logs/entities/audit-log.entity';
import { Module } from '@nestjs/common';
import { WebhooksController } from './webhooks.controller';
import { WebhooksService } from './webhooks.service';
import { DocumentsModule } from '../documents/documents.module';
import { DocumentSignersModule } from '../document-signers/document-signers.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([EsignDocumentEntity, AuditLogEntity]),
    DocumentsModule,
    DocumentSignersModule,
  ],
  controllers: [WebhooksController],
  providers: [WebhooksService],
  exports: [WebhooksService],
})
export class WebhookModule {}
