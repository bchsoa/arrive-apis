import { Column, Entity, OneToMany } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';
import { DocumentEntity } from '../../documents/entities/document.entity';
import { BusinessType } from '@hsoa/hsoa-api-documents';

@Entity('document_types')
export class DocumentTypeEntity extends BaseEntity {
  @Column({ name: 'document_type_code' })
  documentTypeCode: string;

  @Column({ name: 'document_type_name' })
  documentTypeName: string;

  @Column({ name: 'document_type_description' })
  documentTypeDescription: string;

  @Column({
    type: 'enum',
    enum: BusinessType,
    name: 'business_type',
  })
  businessType: BusinessType;

  @Column({ name: 'multiple_allowed', default: false })
  multipleAllowed: boolean;

  @Column({ name: 'client_visible', default: true })
  clientVisible: boolean;

  @Column({ name: 'esign_enabled', default: true })
  eSignEnabled: boolean;

  @Column({ name: 'enabled', default: true })
  enabled: boolean;

  @OneToMany(() => DocumentEntity, (document) => document.documentType)
  documents: DocumentEntity[];
}
