import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';
import { DocumentEntity } from '../../documents/entities/document.entity';

@Entity('document-types')
export class DocumentTypeEntity extends BaseEntity {
  @Column({ name: 'document_type_code' })
  documentTypeCode: string;

  @Column({ name: 'document_type_name' })
  documentTypeName: string;

  @Column({ name: 'document_type_description' })
  documentTypeDescription: string;

  @Column({ name: 'business_type' })
  businessType: string;

  @Column({ name: 'multiple_allowed', default: false })
  multipleAllowed: boolean;

  @Column({ name: 'client_visible', default: true })
  clientVisible: boolean;

  @Column({ name: 'esign_enabled', default: true })
  eSignEnabled: boolean;

  @Column({ name: 'enabled', default: true })
  enabled: boolean;

  @OneToMany(() => DocumentEntity, (document) => document.documentTypeCode)
  documents: DocumentEntity[];
}
