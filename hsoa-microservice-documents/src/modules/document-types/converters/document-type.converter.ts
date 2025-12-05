import { DocumentTypeEntity } from '../entities/document-type.entity';
import { DocumentType } from '@hsoa/hsoa-api-documents';

export function convertDocumentTypeEntity(
  entity: DocumentTypeEntity,
): DocumentType {
  return Object.assign(new DocumentType(), {
    ...entity,
  });
}

export function convertDocumentTypeEntities(
  entities: DocumentTypeEntity[],
): DocumentType[] {
  return entities.map((e) => convertDocumentTypeEntity(e));
}
