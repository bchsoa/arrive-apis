import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';

@Entity('documents')
export class DocumentEntity extends BaseEntity {
  @Column({ name: 'document_name' })
  documentName: string;

  @Column({ name: 'document_type_code' })
  documentTypeCode: string;

  @Column({ name: 'document_template_code' })
  documentTemplateCode: string;

  @Column({ name: 'business_type' })
  businessType: string;

  @Column({ name: 'business_transaction_id' })
  businessTransactionId: string;

  @Column({ name: 'status' })
  status: string;

  @Column({ name: 'document_pages' })
  documentPages: number;

  @Column({ name: 'doc_data_json' })
  docDataJson: string;

  @Column({ name: 'version_number' })
  versionNumber: number;

  @Column({ name: 'hidden', default: false })
  hidden: boolean;
}
