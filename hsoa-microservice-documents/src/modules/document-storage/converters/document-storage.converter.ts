import { DocumentStorageEntity } from '../entities/document-storage.entity';
import { DocumentStorage, FileType } from '@hsoa/hsoa-api-documents';

export function convertDocumentStorageEntity(
  entity: DocumentStorageEntity,
): DocumentStorage {
  const { document, ...rest } = entity;
  return {
    ...rest,
    documentId: document.id,
    fileType: entity.fileType as FileType,
  };
}
export function convertDocumentStorageEntities(
  entities: DocumentStorageEntity[],
): DocumentStorage[] {
  return entities.map((e) => convertDocumentStorageEntity(e));
}
