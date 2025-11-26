import { Column, Entity, JoinColumn, OneToOne } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';
import { DocumentEntity } from '../../documents/entities/document.entity';

@Entity('esign-documents')
export class EsignDocumentEntity extends BaseEntity {
  @OneToOne(() => DocumentEntity, (document) => document.id)
  @JoinColumn({ name: 'document_id' })
  documentId: string;

  @Column({ name: 'esign_provider_code' })
  eSignProviderCode: string;

  @Column({ name: 'provider_envelope_id' })
  providerEnvelopeId: string;

  @Column({ name: 'status' })
  status: string;

  @Column({ name: 'request_json' })
  requestJson: string;

  @Column({ name: 'response_json' })
  responseJson: string;
}
