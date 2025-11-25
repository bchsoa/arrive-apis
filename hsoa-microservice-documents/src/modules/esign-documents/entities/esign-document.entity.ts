import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';

@Entity('esign-documents')
export class EsignDocumentEntity extends BaseEntity {
  @Column({ name: 'document_id' })
  documentId: string;

  @Column({ name: 'esign_provider_code' })
  eSignProviderCode: string;

  @Column({ name: 'status' })
  status: string;

  @Column({ name: 'request_json' })
  requestJson: string;

  @Column({ name: 'response_json' })
  responseJson: string;
}
