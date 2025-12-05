import { DocumentEntity } from '../entities/document.entity';
import { Document } from '@hsoa/hsoa-api-documents';

export function convertDocumentEntity(entity: DocumentEntity): Document {
  return Object.assign(new Document(), {
    ...entity,
  });
}

export function convertDocumentEntities(
  entities: DocumentEntity[],
): Document[] {
  return entities.map((e) => convertDocumentEntity(e));
}
