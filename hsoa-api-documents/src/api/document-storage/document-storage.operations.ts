import { CreateDocumentStorageRequest } from './input/create.document-storage.request';
import { GenerateProviderSignedUrlForTokenDocumentStorageRequest } from './input/generate-provider-signed-url-for-token.document-storage.request';
import { GenerateCustomSignedUrlDocumentStorageRequest } from './input/generate-custom-signed-url.document-storage.request';
import { CreateDocumentStorageResponse } from './output/create.document-storage.response';
import { GenerateProviderSignedUrlForTokenDocumentStorageResponse } from './output/generate-provider-signed-url-for-token.document-storage.response';
import { GenerateCustomSignedUrlDocumentStorageResponse } from './output/generate-custom-signed-url.document-storage.response';
import { GetDocumentStorageResponse } from './output/get.document-storage.response';
import { GetDocumentStoragesResponse } from './output/get.document-storages.response';

export abstract class DocumentStorageOperations {
  abstract create(
    request: CreateDocumentStorageRequest,
  ): Promise<CreateDocumentStorageResponse>;
  abstract findAll(): Promise<GetDocumentStoragesResponse>;
  abstract findOne(id: string): Promise<GetDocumentStorageResponse>;
  abstract remove(id: string): Promise<void>;
  abstract generateCustomSignedUrl(
    data: GenerateCustomSignedUrlDocumentStorageRequest,
  ): Promise<GenerateCustomSignedUrlDocumentStorageResponse>;
  abstract generateProviderSignedUrlForToken(
    data: GenerateProviderSignedUrlForTokenDocumentStorageRequest,
  ): Promise<GenerateProviderSignedUrlForTokenDocumentStorageResponse>;
}
