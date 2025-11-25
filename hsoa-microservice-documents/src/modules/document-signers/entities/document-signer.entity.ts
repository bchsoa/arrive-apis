import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';

@Entity('document-signers')
export class DocumentSignerEntity extends BaseEntity {
  @Column({ name: 'document_id' })
  documentId: string;

  @Column({ name: 'party_id' })
  partyId: string;

  @Column({ name: 'signer_name' })
  signerName: string;

  @Column({ name: 'signer_email' })
  signerEmail: string;

  @Column({ name: 'signer_phone' })
  signerPhone: string;

  @Column({ name: 'signer_role' })
  signerRole: string;

  @Column({ name: 'signer_order' })
  signerOrder: number;

  @Column({ name: 'is_signed', default: false })
  isSigned: boolean;

  @Column({ name: 'signed_at', type: 'timestamptz' })
  signedAt: Date;
}
