import { Module } from '@nestjs/common';
import { TransactionDocumentsService } from './transaction-documents.service';
import { TransactionDocumentsController } from './transaction-documents.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BrokerageTransactionDocumentEntity } from './entities/transaction-document.entity';
import { DocumentsApiModule } from '@hsoa/hsoa-api-documents';
import { BrokerageTransactionDocumentConverter } from './converters/brokerage-transaction-document.converter';

@Module({
  imports: [
    TypeOrmModule.forFeature([BrokerageTransactionDocumentEntity]),
    DocumentsApiModule,
  ],
  controllers: [TransactionDocumentsController],
  providers: [
    TransactionDocumentsService,
    BrokerageTransactionDocumentConverter,
  ],
  exports: [BrokerageTransactionDocumentConverter],
})
export class TransactionDocumentsModule {}
