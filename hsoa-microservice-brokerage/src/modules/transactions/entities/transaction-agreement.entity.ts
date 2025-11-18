import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';
import { BrokerageTransactionEntity } from './transaction.entity';
import { AgentEntity } from '../../agents/entities/agent.entity';
import { TransactionAgreementStatus } from '@hsoa/hsoa-api-brokerage';

@Entity('brokerage_transaction_agreements')
export class BrokerageTransactionAgreementEntity extends BaseEntity {
  @ManyToOne(() => AgentEntity, (agent) => agent.transactionAgreements)
  agent: AgentEntity;

  @ManyToOne(
    () => BrokerageTransactionEntity,
    (transaction) => transaction.transactionAgreements,
  )
  @JoinColumn({
    name: 'transaction_id',
    foreignKeyConstraintName: 'fk_transaction_agreements_transaction_id',
  })
  transaction: BrokerageTransactionEntity;

  @Column({
    type: 'enum',
    enum: TransactionAgreementStatus,
    nullable: true,
  })
  transactionAgreementStatus: TransactionAgreementStatus =
    TransactionAgreementStatus.PENDING;

  @Column({ type: 'timestamptz' })
  startDate: Date;

  @Column({ type: 'timestamptz', nullable: true })
  endDate: Date;

  @Column({ nullable: true })
  data?: string;

  @Column({ nullable: true, type: 'timestamptz' })
  signedAt?: Date;
}
