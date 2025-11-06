import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BrokerageTransactionEntity } from '../../transactions/entities/transaction.entity';
import { AgentEntity } from '../../agents/entities/agent.entity';
import { PartyType } from '@hsoa/hsoa-api-brokerage';
import { BaseEntity } from '@hsoa/hsoa-library-commons';

@Entity('parties')
export class PartyEntity extends BaseEntity {
  @ManyToOne(
    () => BrokerageTransactionEntity,
    (transaction) => transaction.parties,
  )
  @JoinColumn({
    name: 'brokerage_transaction_id',
    foreignKeyConstraintName: 'brokerage_transactions_party_fk',
  })
  transaction: BrokerageTransactionEntity;

  @Column()
  userId: string;

  agent: AgentEntity;

  @Column({
    type: 'enum',
    enum: PartyType,
    nullable: true,
  })
  partyType: PartyType;

  @Column()
  verified: boolean = true;

  @Column()
  enabled: boolean = true;
}
