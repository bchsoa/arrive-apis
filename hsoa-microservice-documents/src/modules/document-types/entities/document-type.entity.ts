import { Column, Entity, OneToMany } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';
import { DocumentEntity } from '../../documents/entities/document.entity';
import { BusinessType } from '@hsoa/hsoa-api-documents';

@Entity('document_types')
export class DocumentTypeEntity extends BaseEntity {
  @Column()
  documentTypeCode: string;

  @Column()
  documentTypeName: string;

  @Column()
  documentTypeDescription: string;

  @Column({
    type: 'enum',
    enum: BusinessType,
  })
  businessType: BusinessType;

  @Column({ default: false })
  multipleAllowed: boolean;

  @Column({ default: true })
  clientVisible: boolean;

  @Column({ name: 'esign_enabled', default: true })
  eSignEnabled: boolean;

  @Column({ default: true })
  enabled: boolean;

  @OneToMany(() => DocumentEntity, (document) => document.documentType)
  documents: DocumentEntity[];
}
