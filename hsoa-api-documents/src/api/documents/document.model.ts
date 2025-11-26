import { BusinessType } from '../business-type.enum';

export class DocumentModel {
  id!: string;
  createdBy!: string;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt?: Date;
  deleted!: boolean;
  documentName: string;
  documentTypeCode: string;
  documentTemplateCode: string;
  businessType: BusinessType;
  businessTransactionId: string;
  status: string;
  documentPages?: number;
  docDataJson?: string;
  versionNumber: number;
  hidden: boolean;
}
