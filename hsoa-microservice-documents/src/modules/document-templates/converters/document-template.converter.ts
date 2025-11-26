import { DocumentTemplateEntity } from '../entities/document-template.entity';
import { DocumentTemplateModel } from '@hsoa/hsoa-api-documents';
import { DocumentType } from '@hsoa/hsoa-api-documents';
import { ProviderCode } from '@hsoa/hsoa-api-documents';

export function convertDocumentTemplateEntity(
  input: DocumentTemplateEntity,
): DocumentTemplateModel {
  const model = new DocumentTemplateModel();
  model.id = input.id;
  model.createdBy = input.createdBy;
  model.createdAt = input.createdAt;
  model.updatedAt = input.updatedAt;
  model.templateCode = input.templateCode;
  model.templateName = input.templateName;
  model.documentTypeCode = DocumentType[input.documentTypeCode];
  model.templateProviderCode = ProviderCode[input.templateProviderCode];
  model.templateFormat = input.templateFormat;
  model.templateVersion = input.templateVersion;
  model.templateUrl = input.templateUrl;
  model.contentText = input.contentText;
  model.variablesJson = input.variablesJson;
  model.enabled = input.enabled;
  return model;
}

export function convertDocumentTemplateEntities(
  input: DocumentTemplateEntity[],
): DocumentTemplateModel[] {
  return input.map((e) => convertDocumentTemplateEntity(e));
}
