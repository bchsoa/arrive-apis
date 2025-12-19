import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';
import { DocumentEntity } from '../../documents/entities/document.entity';
import { SignerRole } from '@hsoa/hsoa-api-documents';

@Entity('document_signers')
export class DocumentSignerEntity extends BaseEntity {
  @ManyToOne(() => DocumentEntity, (document) => document.documentSigners)
  @JoinColumn({
    name: 'document_id',
    foreignKeyConstraintName: 'document_document_signer_fk',
  })
  document: DocumentEntity;

  @Column({ name: 'party_id' })
  partyId: string;

  @Column({ name: 'signer_name' })
  signerName: string;

  @Column({ name: 'signer_email' })
  signerEmail: string;

  @Column({ name: 'signer_phone' })
  signerPhone: string;

  @Column({
    type: 'enum',
    enum: SignerRole,
    name: 'signer_role',
  })
  signerRole: SignerRole;

  @Column({ name: 'signer_order' })
  signerOrder: number;

  @Column({ name: 'is_signed', default: false })
  isSigned: boolean;

  @Column({ name: 'signed_at', type: 'timestamptz', nullable: true })
  signedAt: Date;
}
