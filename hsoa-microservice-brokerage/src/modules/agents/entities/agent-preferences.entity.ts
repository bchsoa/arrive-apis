import { Column, Entity, JoinColumn, OneToOne } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';
import { AgentCommunicationPreference } from '@hsoa/hsoa-api-brokerage';
import { AgentEntity } from './agent.entity';

@Entity('agent_preferences')
export class AgentPreferencesEntity extends BaseEntity {
  @OneToOne(() => AgentEntity)
  @JoinColumn({
    name: 'agent_id',
    foreignKeyConstraintName: 'fk_agent_preferences_agent_id',
  })
  agent: AgentEntity;

  @Column({
    type: 'enum',
    enum: AgentCommunicationPreference,
    nullable: true,
  })
  communicationPreference?: AgentCommunicationPreference;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  commissionPercentage?: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  flatFeeCommission?: number;
}
