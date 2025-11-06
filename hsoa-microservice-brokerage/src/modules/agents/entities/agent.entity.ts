import { Column, Entity, OneToMany } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';
import { BrokerageTransactionAgreementEntity } from '../../transactions/entities/transaction-agreement.entity';

@Entity('agents')
export class AgentEntity extends BaseEntity {
  @Column()
  userId: string;

  @OneToMany(
    () => BrokerageTransactionAgreementEntity,
    (transactionAgreement) => transactionAgreement.agent,
  )
  transactionAgreements: BrokerageTransactionAgreementEntity[];
}
