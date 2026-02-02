import { Column, Entity, JoinColumn, OneToOne } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';
import { DocumentEntity } from '../../documents/entities/document.entity';
import { ProviderCode } from '@hsoa/hsoa-api-documents';

@Entity('esign_documents')
export class EsignDocumentEntity extends BaseEntity {
  @OneToOne(() => DocumentEntity, (document) => document.id)
  @JoinColumn({ name: 'document_id' })
  document: DocumentEntity;

  @Column({
    type: 'enum',
    enum: ProviderCode,
    name: 'esign_provider_code',
  })
  eSignProviderCode: ProviderCode;

  @Column()
  providerEnvelopeId: string;

  @Column()
  status: string;

  @Column()
  requestJson: string;

  @Column()
  responseJson: string;
}
