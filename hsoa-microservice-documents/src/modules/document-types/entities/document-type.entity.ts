import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';

@Entity('document-types')
export class DocumentTypeEntity extends BaseEntity {
  @Column({ name: 'document_type_code' })
  documentTypeCode: string;

  @Column({ name: 'document_type_Name' })
  documentTypeName: string;

  @Column({ name: 'document_type_Description' })
  documentTypeDescription: string;

  @Column({ name: 'business_type' })
  businessType: string;

  @Column({ name: 'multiple_allowed' })
  multipleAllowed: boolean;

  @Column({ name: 'client_visible' })
  clientVisible: boolean;

  @Column({ name: 'esign_enabled' })
  eSignEnabled: boolean;

  @Column({ name: 'enabled', default: true })
  enabled: boolean;
}
