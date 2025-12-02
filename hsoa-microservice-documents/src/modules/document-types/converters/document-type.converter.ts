import { DocumentTypeEntity } from '../entities/document-type.entity';
import { DocumentType } from '@hsoa/hsoa-api-documents';
import { DocumentTypeCode } from '@hsoa/hsoa-api-documents';
import { BusinessType } from '@hsoa/hsoa-api-documents';

export function convertDocumentTypeEntity(
  input: DocumentTypeEntity,
): DocumentType {
  const model = new DocumentType();
  model.id = input.id;
  model.createdBy = input.createdBy;
  model.createdAt = input.createdAt;
  model.updatedAt = input.updatedAt;
  model.documentTypeCode = DocumentTypeCode[input.documentTypeCode];
  model.documentTypeName = input.documentTypeName;
  model.documentTypeDescription = input.documentTypeDescription;
  model.businessType = BusinessType[input.businessType];
  model.multipleAllowed = input.multipleAllowed;
  model.clientVisible = input.clientVisible;
  model.eSignEnabled = input.eSignEnabled;
  model.enabled = input.enabled;
  return model;
}

export function convertDocumentTypeEntities(
  input: DocumentTypeEntity[],
): DocumentType[] {
  return input.map((e) => convertDocumentTypeEntity(e));
}
