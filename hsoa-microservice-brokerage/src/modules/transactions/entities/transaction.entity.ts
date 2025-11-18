import {
  FinancingType,
  SourceSystem,
  TransactionStatus,
  TransactionType,
  PropertyType,
} from '@hsoa/hsoa-api-brokerage';
import { Column, Entity, JoinColumn, OneToMany, OneToOne } from 'typeorm';
import { AgentEntity } from '../../agents/entities/agent.entity';
import { PartyEntity } from '../../parties/entities/party.entity';
import { BaseEntity } from '@hsoa/hsoa-library-commons';
import { BrokerageTransactionAgreementEntity } from './transaction-agreement.entity';
import { BrokerageTransactionDocumentEntity } from './transaction-document.entity';

@Entity('brokerage_transactions')
export class BrokerageTransactionEntity extends BaseEntity {
  @OneToOne(() => AgentEntity)
  @JoinColumn({
    name: 'buyer_agent_id',
    foreignKeyConstraintName: 'fk_agents_buyer_agent_id',
  })
  buyerAgent: AgentEntity;

  @OneToOne(() => AgentEntity)
  @JoinColumn({
    name: 'seller_agent_id',
    foreignKeyConstraintName: 'fk_agents_seller_agent_id',
  })
  sellerAgent: AgentEntity;

  @OneToMany(() => PartyEntity, (party) => party.transaction)
  parties: PartyEntity[];

  @OneToMany(
    () => BrokerageTransactionAgreementEntity,
    (agreement) => agreement.transaction,
  )
  transactionAgreements: BrokerageTransactionAgreementEntity[];

  @OneToMany(
    () => BrokerageTransactionDocumentEntity,
    (document) => document.transaction,
  )
  transactionDocuments: BrokerageTransactionDocumentEntity[];

  @Column()
  title: string;

  @Column({ nullable: true })
  photo?: string;

  @Column()
  streetDirectionPrefix: string;

  @Column()
  streetName: string;

  @Column()
  streetSuffix: string;

  @Column()
  unitNumber: string;

  @Column()
  city: string;

  @Column()
  state: string;

  @Column()
  postalCode: string;

  @Column({ type: 'timestamptz', nullable: true })
  reviewDate: Date;

  @Column({ default: false })
  isUnderContract?: boolean = false;

  @Column({ type: 'timestamptz', nullable: true })
  contractDate: Date;

  @Column({ type: 'timestamptz', nullable: true })
  closedDate?: Date;

  @Column({ nullable: true })
  closedReason?: string;

  @Column({
    type: 'enum',
    enum: FinancingType,
    nullable: true,
  })
  financingType?: FinancingType;

  @Column({
    type: 'enum',
    enum: PropertyType,
  })
  propertyType: PropertyType;

  @Column({
    type: 'enum',
    enum: SourceSystem,
  })
  sourceSystem: SourceSystem = SourceSystem.ARRIVE;

  @Column({
    type: 'enum',
    enum: TransactionType,
    nullable: true,
  })
  transactionType?: TransactionType = TransactionType.SALE;

  @Column({
    type: 'enum',
    enum: TransactionStatus,
    nullable: true,
  })
  status?: TransactionStatus = TransactionStatus.PENDING;

  @Column({ default: true })
  isActive?: boolean = true;
}
