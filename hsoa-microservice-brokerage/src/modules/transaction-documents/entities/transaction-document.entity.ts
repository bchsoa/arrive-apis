import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';
import { BrokerageTransactionEntity } from '../../transactions/entities/transaction.entity';

@Entity('brokerage_transaction_documents')
export class BrokerageTransactionDocumentEntity extends BaseEntity {
  @ManyToOne(
    () => BrokerageTransactionEntity,
    (transaction) => transaction.transactionDocuments,
  )
  @JoinColumn({
    name: 'transaction_id',
    foreignKeyConstraintName: 'fk_transaction_documents_transaction_id',
  })
  transaction: BrokerageTransactionEntity;

  @Column()
  documentId: string;

  @Column()
  documentName: string;

  @Column()
  documentTypeId: string;
}
