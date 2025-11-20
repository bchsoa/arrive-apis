import { Column, Entity, OneToMany } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';
import { BrokerageTransactionAgreementEntity } from '../../transactions/entities/transaction-agreement.entity';
import { BrokerageTransactionEntity } from '../../transactions/entities/transaction.entity';

@Entity('agents')
export class AgentEntity extends BaseEntity {
  @Column()
  userId: string;

  @OneToMany(
    () => BrokerageTransactionAgreementEntity,
    (transactionAgreement) => transactionAgreement.agent,
  )
  transactionAgreements: BrokerageTransactionAgreementEntity[];

  @OneToMany(
    () => BrokerageTransactionEntity,
    (transaction) => transaction.buyerAgent,
  )
  buyerTransactions: BrokerageTransactionEntity[];

  @OneToMany(
    () => BrokerageTransactionEntity,
    (transaction) => transaction.sellerAgent,
  )
  sellerTransactions: BrokerageTransactionEntity[];
}
