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

/**
 * Type definition for the docDataJson field
 */
export interface DocData {
  envelopeId: string;
  agreementId: string;
}

/**
 * Type guard to validate DocData structure
 */
export function isDocData(obj: unknown): obj is DocData {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    'envelopeId' in obj &&
    'agreementId' in obj &&
    typeof (obj as DocData).envelopeId === 'string' &&
    typeof (obj as DocData).agreementId === 'string'
  );
}

/**
 * Safely parse a JSON string into DocData
 * @throws Error if the JSON is invalid or doesn't match DocData structure
 */
export function parseDocData(jsonString: string): DocData {
  const parsed: unknown = JSON.parse(jsonString);

  if (!isDocData(parsed)) {
    throw new Error(
      'Invalid DocData structure: must contain envelopeId and agreementId strings',
    );
  }

  return parsed;
}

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

  @Column({ type: 'json', name: 'doc_data_json', nullable: true })
  docDataJson?: DocData;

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
