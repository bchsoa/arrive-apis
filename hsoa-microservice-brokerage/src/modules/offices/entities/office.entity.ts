import { Column, Entity, JoinColumn, ManyToMany, ManyToOne } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';
import { CompanyEntity } from '../../companies/entities/company.entity';
import { AgentEntity } from '../../agents/entities/agent.entity';

@Entity('offices')
export class OfficeEntity extends BaseEntity {
  @Column()
  name: string;

  @ManyToOne(() => CompanyEntity, { nullable: true })
  @JoinColumn({
    name: 'company_id',
    foreignKeyConstraintName: 'fk_offices_id',
  })
  company?: CompanyEntity | undefined;

  @Column({ nullable: true })
  email?: string;

  @Column({ name: 'tms_email', nullable: true })
  tmsEmail?: string;

  @Column({ nullable: true })
  phone?: string;

  @Column()
  address1: string;

  @Column({ nullable: true })
  address2?: string;

  @Column()
  city: string;

  @Column()
  state: string;

  @Column()
  postalCode: string;

  @Column()
  enabled: boolean = true;

  @ManyToMany(() => AgentEntity, (agent) => agent.offices)
  agents?: AgentEntity[];
}
