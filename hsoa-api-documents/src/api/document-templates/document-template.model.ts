import { ProviderCode } from '../provider-code.enum';
import { DocumentTypeCode } from './document-type-code.enum';

export class DocumentTemplate {
  id!: string;
  createdBy!: string;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt?: Date;
  deleted!: boolean;
  templateCode: string;
  templateName: string;
  documentTypeCode: DocumentTypeCode;
  templateProviderCode: ProviderCode;
  templateFormat?: string;
  templateVersion: number;
  templateUrl?: string;
  contentText?: string;
  variablesJson?: string;
  enabled: boolean;
}
