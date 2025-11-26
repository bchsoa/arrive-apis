import { ProviderCode } from '../provider-code.enum';
import { DocumentType } from './document-type.enum';

export class DocumentTemplateModel {
  id!: string;
  createdBy!: string;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt?: Date;
  deleted!: boolean;
  templateCode: string;
  templateName: string;
  documentTypeCode: DocumentType;
  templateProviderCode: ProviderCode;
  templateFormat: string;
  templateVersion: number;
  templateUrl: string;
  contentText?: string;
  variablesJson?: string;
  enabled: boolean;
}
