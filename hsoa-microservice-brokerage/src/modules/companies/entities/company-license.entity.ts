import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';
import { CompanyEntity } from './company.entity';

@Entity('company_licenses')
@Index('unique_active_license_per_company_state', ['company', 'licenseState'], {
  where: 'active = true',
  unique: true,
})
export class CompanyLicenseEntity extends BaseEntity {
  @Column()
  licenseNumber: string;

  @Column({ length: 30 })
  licenseState: string;

  @Column({ length: 50, nullable: true })
  licenseName?: string;

  @Column({ type: 'text', nullable: true })
  licenseDescription?: string;

  @Column({ default: true })
  active: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  deactivatedAt?: Date;

  @Column({ type: 'uuid', nullable: true })
  deactivatedBy?: string;

  @ManyToOne(() => CompanyEntity, (company) => company.companyLicenses)
  @JoinColumn({
    name: 'company_id',
    foreignKeyConstraintName: 'companies_company_licenses_fk',
  })
  company: CompanyEntity;
}
