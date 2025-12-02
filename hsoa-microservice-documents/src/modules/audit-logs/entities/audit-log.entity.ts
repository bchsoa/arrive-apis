import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';

@Entity('audit_logs')
export class AuditLogEntity extends BaseEntity {
  @Column({ name: 'table_name' })
  tableName: string;

  @Column({ name: 'table_primary_id' })
  tablePrimaryId: string;

  @Column({ name: 'action' })
  action: string;

  @Column({ name: 'change_summary' })
  changeSummary: string;

  @Column({ name: 'old_data_json' })
  oldDataJson: string;

  @Column({ name: 'new_data_json' })
  newDataJson: string;
}
