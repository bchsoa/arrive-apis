import { TypeOrmModule } from '@nestjs/typeorm';
import { EsignDocumentEntity } from '../esign-documents/entities/esign-document.entity';
import { AuditLogEntity } from '../audit-logs/entities/audit-log.entity';
import { Module } from '@nestjs/common';
import { WebhooksController } from './webhooks.controller';
import { WebhooksService } from './webhooks.service';

@Module({
  imports: [TypeOrmModule.forFeature([EsignDocumentEntity, AuditLogEntity])],
  controllers: [WebhooksController],
  providers: [WebhooksService],
  exports: [WebhooksService],
})
export class WebhookModule {}
