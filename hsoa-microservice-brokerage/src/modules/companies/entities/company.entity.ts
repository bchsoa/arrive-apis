import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';
import { CompanyLicenseEntity } from './company-license.entity';

@Entity('companies')
export class CompanyEntity extends BaseEntity {
  @Column()
  name: string;

  @ManyToOne(
    () => CompanyEntity,
    (company): CompanyEntity[] | undefined => company.children,
    {
      nullable: true,
      onDelete: 'SET NULL',
    },
  )
  @JoinColumn({
    name: 'parent_id',
    foreignKeyConstraintName: 'fk_companies_parent_id',
  })
  parent?: CompanyEntity | undefined;

  @OneToMany(
    () => CompanyEntity,
    (company: CompanyEntity): CompanyEntity | undefined => company.parent,
  )
  children?: CompanyEntity[];

  @OneToMany(
    () => CompanyLicenseEntity,
    (license: CompanyLicenseEntity) => license.company,
  )
  companyLicenses: CompanyLicenseEntity[];

  @Column({ type: 'integer', nullable: true })
  relianceCompanyId?: number;

  @Column({ type: 'uuid', nullable: true })
  rosterCompanyId?: string;

  @Column({ nullable: true })
  address1?: string;

  @Column({ nullable: true })
  address2?: string;

  @Column({ nullable: true })
  city?: string;

  @Column({ nullable: true })
  state?: string;

  @Column({ nullable: true })
  postalCode?: string;

  @Column()
  enabled: boolean = true;
}
