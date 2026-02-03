import {
  FinancingType,
  SourceSystem,
  TransactionStatus,
  TransactionType,
  PropertyType,
} from '@hsoa/hsoa-api-brokerage';
import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { AgentEntity } from '../../agents/entities/agent.entity';
import { PartyEntity } from '../../parties/entities/party.entity';
import { BaseEntity } from '@hsoa/hsoa-library-commons';
import { BrokerageTransactionAgreementEntity } from './transaction-agreement.entity';
import { BrokerageTransactionDocumentEntity } from '../../transaction-documents/entities/transaction-document.entity';
import { OfficeEntity } from '../../offices/entities/office.entity';

/**
 * NOTE: PostgreSQL truncates enum type names to 63 characters (NAMEDATALEN limit).
 * The enum `brokerage_transaction_agreements_transaction_agreement_status_enum` (66 chars)
 * is stored as `..._status_e` (63 chars) in the database. This causes TypeORM's
 * `migration:generate` to detect false drift. This is cosmetic and does NOT affect
 * runtime queries (which use enum VALUES, not type names). See ENVELOPE_LIFECYCLE_CLEANUP.md.
 */
@Entity('brokerage_transactions')
export class BrokerageTransactionEntity extends BaseEntity {
  @ManyToOne(() => AgentEntity)
  @JoinColumn({
    name: 'buyer_agent_id',
    foreignKeyConstraintName: 'fk_agents_buyer_agent_id',
  })
  buyerAgent: AgentEntity;

  @ManyToOne(() => AgentEntity)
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

  @Column({ nullable: true })
  title: string;

  @Column({ nullable: true })
  photo?: string;

  @Column({ nullable: true })
  streetDirectionPrefix: string;

  @Column({ nullable: true })
  streetName: string;

  @Column({ nullable: true })
  streetSuffix: string;

  @Column({ nullable: true })
  unitNumber: string;

  @Column({ nullable: true })
  city: string;

  @Column({ nullable: true })
  state: string;

  @Column({ nullable: true })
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
    nullable: true,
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

  @Column({ nullable: true })
  envelopeId?: string;

  @Column({ type: 'jsonb', nullable: true })
  mortgageAddendum?: Record<string, any>;

  @Column({ type: 'jsonb', nullable: true })
  titleAddendum?: Record<string, any>;

  @Column({ type: 'jsonb', nullable: true })
  insuranceAddendum?: Record<string, any>;

  @Column({ type: 'jsonb', nullable: true })
  phmSurvey?: Record<string, any>;

  @ManyToOne(() => OfficeEntity, { nullable: true })
  @JoinColumn({
    name: 'office_id',
    foreignKeyConstraintName: 'fk_transactions_office_id',
  })
  office?: OfficeEntity;
}
