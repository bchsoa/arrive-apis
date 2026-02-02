import { Column, Entity } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';

@Entity('audit_logs')
export class AuditLogEntity extends BaseEntity {
  @Column()
  tableName: string;

  @Column()
  tablePrimaryId: string;

  @Column()
  action: string;

  @Column()
  changeSummary: string;

  @Column()
  oldDataJson: string;

  @Column()
  newDataJson: string;
}
