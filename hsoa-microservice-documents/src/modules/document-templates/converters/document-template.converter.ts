import { DocumentTemplateEntity } from '../entities/document-template.entity';
import { DocumentTemplate } from '@hsoa/hsoa-api-documents';

export function convertDocumentTemplateEntity(
  entity: DocumentTemplateEntity,
): DocumentTemplate {
  const { ...rest } = entity;
  return { ...rest };
}

export function convertDocumentTemplateEntities(
  entities: DocumentTemplateEntity[],
): DocumentTemplate[] {
  return entities.map((e) => convertDocumentTemplateEntity(e));
}
