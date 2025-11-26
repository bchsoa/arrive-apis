import { SignerRole } from './signer-role.enum';

export class DocumentSignerModel {
  id!: string;
  createdBy!: string;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt?: Date;
  deleted!: boolean;
  documentId: string;
  partyId: string;
  signerName: string;
  signerEmail: string;
  signerPhone: string;
  signerRole: SignerRole;
  signerOrder: number;
  isSigned: boolean;
  signedAt: Date;
}
