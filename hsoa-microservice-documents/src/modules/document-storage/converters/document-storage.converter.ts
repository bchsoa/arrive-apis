import { DocumentStorageEntity } from '../entities/document-storage.entity';
import { DocumentStorage } from '@hsoa/hsoa-api-documents';
import { FileType } from '@hsoa/hsoa-api-documents';
import { StorageProvider } from '@hsoa/hsoa-api-documents';

export function convertDocumentStorageEntity(
  input: DocumentStorageEntity,
): DocumentStorage {
  return Object.assign(new DocumentStorage(), {
    ...input,
    documentId: input.documentId.id,
    fileType: FileType[input.fileType],
    storageProviderCode: StorageProvider[input.storageProviderCode],
  });
}

export function convertDocumentStorageEntities(
  input: DocumentStorageEntity[],
): DocumentStorage[] {
  return input.map((e) => convertDocumentStorageEntity(e));
}
