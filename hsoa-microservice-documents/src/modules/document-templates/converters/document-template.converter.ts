import { DocumentTemplateEntity } from '../entities/document-template.entity';
import { DocumentTemplate } from '@hsoa/hsoa-api-documents';
import { DocumentType } from '@hsoa/hsoa-api-documents';
import { ProviderCode } from '@hsoa/hsoa-api-documents';

export function convertDocumentTemplateEntity(
  input: DocumentTemplateEntity,
): DocumentTemplate {
  return Object.assign(new DocumentTemplate(), {
    ...input,
    documentTypeCode: DocumentType[input.documentTypeCode],
    templateProviderCode: ProviderCode[input.templateProviderCode],
  });
}

export function convertDocumentTemplateEntities(
  input: DocumentTemplateEntity[],
): DocumentTemplate[] {
  return input.map((e) => convertDocumentTemplateEntity(e));
}
