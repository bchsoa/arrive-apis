import { DocumentStorageEntity } from '../entities/document-storage.entity';
import { DocumentStorageModel } from '@hsoa/hsoa-api-documents';
import { FileType } from '@hsoa/hsoa-api-documents';
import { StorageProvider } from '@hsoa/hsoa-api-documents';

export function convertDocumentStorageEntity(
  input: DocumentStorageEntity,
): DocumentStorageModel {
  const model = new DocumentStorageModel();
  model.id = input.id;
  model.createdBy = input.createdBy;
  model.createdAt = input.createdAt;
  model.updatedAt = input.updatedAt;
  model.documentId = input.documentId.id;
  model.fileName = input.fileName;
  model.fileSize = input.fileSize;
  model.fileType = FileType[input.fileType];
  model.storageProviderCode = StorageProvider[input.storageProviderCode];
  model.fileUrl = input.fileUrl;
  model.checksum = input.checksum;
  model.versionNumber = input.versionNumber;
  model.enabled = input.enabled;
  return model;
}

export function convertDocumentStorageEntities(
  input: DocumentStorageEntity[],
): DocumentStorageModel[] {
  return input.map((e) => convertDocumentStorageEntity(e));
}
