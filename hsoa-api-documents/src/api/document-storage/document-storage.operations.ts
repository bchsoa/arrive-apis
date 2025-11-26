import { CreateDocumentStorageRequest } from './input/create.document-storage.request';
import { CreateDocumentStorageResponse } from './output/create.document-storage.response';
import { GetDocumentStorageResponse } from './output/get.document-storage.response';
import { GetDocumentStoragesResponse } from './output/get.document-storages.response';

export abstract class DocumentStorageOperations {
  abstract create(
    request: CreateDocumentStorageRequest,
  ): Promise<CreateDocumentStorageResponse>;
  abstract findAll(): Promise<GetDocumentStoragesResponse>;
  abstract findOne(id: string): Promise<GetDocumentStorageResponse>;
  abstract remove(id: string): Promise<void>;
}
