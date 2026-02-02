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

  @Column()
  partyId: string;

  @Column()
  signerName: string;

  @Column()
  signerEmail: string;

  @Column()
  signerPhone: string;

  @Column({
    type: 'enum',
    enum: SignerRole,
  })
  signerRole: SignerRole;

  @Column()
  signerOrder: number;

  @Column({ default: false })
  isSigned: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  signedAt: Date;
}
