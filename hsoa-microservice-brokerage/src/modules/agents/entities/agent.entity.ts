import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';
import { BrokerageTransactionAgreementEntity } from '../../transactions/entities/transaction-agreement.entity';
import { BrokerageTransactionEntity } from '../../transactions/entities/transaction.entity';
import { CompanyEntity } from '../../companies/entities/company.entity';

@Entity('agents')
export class AgentEntity extends BaseEntity {
  @Column()
  userId: string;

  @ManyToOne(() => CompanyEntity, { nullable: true })
  @JoinColumn({
    name: 'company_id',
    foreignKeyConstraintName: 'fk_agents_company_id',
  })
  company?: CompanyEntity;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  commissionPercentage?: number;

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
