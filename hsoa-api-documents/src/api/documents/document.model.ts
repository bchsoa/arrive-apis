import { BusinessType } from '../business-type.enum';

export class Document {
  id!: string;
  createdBy!: string;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt?: Date;
  deleted!: boolean;
  documentName: string;
  documentTypeId: string;
  documentTemplateId: string;
  businessType: BusinessType;
  businessTransactionId: string;
  status: string;
  documentPages?: number;
  docDataJson?: string;
  versionNumber: number;
  hidden: boolean;
}
