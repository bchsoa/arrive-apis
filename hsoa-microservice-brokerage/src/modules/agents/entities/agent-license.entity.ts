import { Column, Entity, JoinColumn, OneToOne } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';
import { AgentEntity } from './agent.entity';

@Entity('agent_licenses')
export class AgentLicenseEntity extends BaseEntity {
  @OneToOne(() => AgentEntity)
  @JoinColumn({
    name: 'buyer_agent_id',
    foreignKeyConstraintName: 'fk_agent_licenses_buyer_agent_id',
  })
  agent: AgentEntity;

  @Column()
  licenseNumber: string;

  @Column()
  licenseState: string;
}
