import { DocumentStorageEntity } from '../entities/document-storage.entity';
import { DocumentStorage } from '@hsoa/hsoa-api-documents';

export function convertDocumentStorageEntity(
  entity: DocumentStorageEntity,
): DocumentStorage {
  const { document, ...rest } = entity;
  return Object.assign(new DocumentStorage(), {
    ...rest,
    documentId: document.id,
  });
}

export function convertDocumentStorageEntities(
  entities: DocumentStorageEntity[],
): DocumentStorage[] {
  return entities.map((e) => convertDocumentStorageEntity(e));
}
