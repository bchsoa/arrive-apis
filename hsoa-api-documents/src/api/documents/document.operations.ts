import { CreateDocumentRequest } from './input/create.document.request';
import { UpdateDocumentRequest } from './input/update.document.request';
import { CreateDocumentResponse } from './output/create.document.response';
import { GetDocumentResponse } from './output/get.document.response';
import { GetDocumentsResponse } from './output/get.documents.response';

export abstract class DocumentOperations {
  abstract create(
    request: CreateDocumentRequest,
  ): Promise<CreateDocumentResponse>;
  abstract findAll(): Promise<GetDocumentsResponse>;
  abstract findOne(id: string): Promise<GetDocumentResponse>;
  abstract findByIds(ids: string[]): Promise<GetDocumentsResponse>;
  abstract update(id: string, request: UpdateDocumentRequest): Promise<void>;
  abstract remove(id: string): Promise<void>;
}
