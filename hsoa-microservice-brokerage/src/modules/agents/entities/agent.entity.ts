import {
  Column,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  OneToMany,
  OneToOne,
} from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';
import { BrokerageTransactionAgreementEntity } from '../../transactions/entities/transaction-agreement.entity';
import { BrokerageTransactionEntity } from '../../transactions/entities/transaction.entity';
import { CompanyEntity } from '../../companies/entities/company.entity';
import { OfficeEntity } from '../../offices/entities/office.entity';
import { AgentPreferencesEntity } from './agent-preferences.entity';
import { AgentLicenseEntity } from './agent-license.entity';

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

  @OneToOne(() => AgentPreferencesEntity, (preferences) => preferences.agent)
  preferences?: AgentPreferencesEntity;

  @OneToOne(() => AgentLicenseEntity, (license) => license.agent)
  license?: AgentLicenseEntity;

  @ManyToMany(() => OfficeEntity, (office) => office.agents)
  @JoinTable({
    name: 'agents_offices', // Name of the junction table
    joinColumn: {
      name: 'agent_id',
      referencedColumnName: 'id',
    },
    inverseJoinColumn: {
      name: 'office_id',
      referencedColumnName: 'id',
    },
  })
  offices?: OfficeEntity[];
}
