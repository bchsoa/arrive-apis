import { DocumentEntity } from '../entities/document.entity';
import { DocumentModel } from '@hsoa/hsoa-api-documents';
import { BusinessType } from '@hsoa/hsoa-api-documents';

export function convertDocumentEntity(input: DocumentEntity): DocumentModel {
  const model = new DocumentModel();
  model.id = input.id;
  model.createdBy = input.createdBy;
  model.createdAt = input.createdAt;
  model.updatedAt = input.updatedAt;
  model.documentName = input.documentName;
  model.documentTypeCode = input.documentTypeCode;
  model.documentTemplateCode = input.documentTemplateCode;
  model.businessType = BusinessType[input.businessType];
  model.businessTransactionId = input.businessTransactionId;
  model.status = input.status;
  model.documentPages = input.documentPages;
  model.docDataJson = input.docDataJson;
  model.versionNumber = input.versionNumber;
  model.hidden = input.hidden;
  return model;
}

export function convertDocumentEntities(
  input: DocumentEntity[],
): DocumentModel[] {
  return input.map((e) => convertDocumentEntity(e));
}
