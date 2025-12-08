import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
} from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';
import { DocumentSignerEntity } from '../../document-signers/entities/document-signer.entity';
import { DocumentStorageEntity } from '../../document-storage/entities/document-storage.entity';
import { DocumentTypeEntity } from '../../document-types/entities/document-type.entity';
import { DocumentTemplateEntity } from '../../document-templates/entities/document-template.entity';
import { EsignDocumentEntity } from '../../esign-documents/entities/esign-document.entity';
import { BusinessType } from '@hsoa/hsoa-api-documents';

@Entity('documents')
export class DocumentEntity extends BaseEntity {
  @Column({ name: 'document_name' })
  documentName: string;

  @ManyToOne(() => DocumentTypeEntity, (documentType) => documentType.documents)
  @JoinColumn({
    name: 'document_type_id',
    foreignKeyConstraintName: 'document_type_document_fk',
  })
  documentType: DocumentTypeEntity;

  @ManyToOne(
    () => DocumentTemplateEntity,
    (documentTemplate) => documentTemplate.documents,
  )
  @JoinColumn({
    name: 'document_template_id',
    foreignKeyConstraintName: 'document_template_document_fk',
  })
  documentTemplate: DocumentTemplateEntity;

  @Column({
    type: 'enum',
    enum: BusinessType,
    name: 'business_type',
  })
  businessType: BusinessType;

  @Column({ name: 'business_transaction_id' })
  businessTransactionId: string;

  @Column({ name: 'status' })
  status: string;

  @Column({ name: 'document_pages', nullable: true })
  documentPages?: number;

  @Column({ name: 'doc_data_json', nullable: true })
  docDataJson?: string;

  @Column({ name: 'version_number' })
  versionNumber: number;

  @Column({ name: 'hidden', default: false })
  hidden: boolean;

  @OneToMany(
    () => DocumentSignerEntity,
    (documentSigner) => documentSigner.document,
  )
  documentSigners: DocumentSignerEntity[];

  @OneToMany(
    () => DocumentStorageEntity,
    (documentStorage) => documentStorage.document,
  )
  documentStorages: DocumentStorageEntity[];

  @OneToOne(
    () => EsignDocumentEntity,
    (eSignDocument) => eSignDocument.document,
  )
  eSignDocument: EsignDocumentEntity;
}
