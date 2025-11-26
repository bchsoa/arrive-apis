import { ProviderCode } from '../provider-code.enum';

export class EsignDocument {
  id!: string;
  createdBy!: string;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt?: Date;
  deleted!: boolean;
  documentId: string;
  eSignProviderCode: ProviderCode;
  providerEnvelopeId: string;
  status: string;
  requestJson: string;
  responseJson: string;
}
