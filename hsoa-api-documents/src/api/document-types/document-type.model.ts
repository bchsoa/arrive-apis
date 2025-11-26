import { BusinessType } from '../business-type.enum';

export class DocumentTypeModel {
  id!: string;
  createdBy!: string;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt?: Date;
  deleted!: boolean;
  documentTypeCode: string;
  documentTypeName: string;
  documentTypeDescription: string;
  businessType: BusinessType;
  multipleAllowed: boolean;
  clientVisible: boolean;
  eSignEnabled: boolean;
  enabled: boolean;
}
