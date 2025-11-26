import { CreateEsignDocumentRequest } from './input/create.esign-document.request';
import { UpdateEsignDocumentRequest } from './input/update.esign-document.request';
import { CreateEsignDocumentResponse } from './output/create.esign-document.response';
import { GetEsignDocumentResponse } from './output/get.esign-document.response';
import { GetEsignDocumentsResponse } from './output/get.esign-documents.response';

export abstract class EsignDocumentOperations {
  abstract create(
    request: CreateEsignDocumentRequest,
  ): Promise<CreateEsignDocumentResponse>;
  abstract findAll(): Promise<GetEsignDocumentsResponse>;
  abstract findOne(id: string): Promise<GetEsignDocumentResponse>;
  abstract update(
    id: string,
    request: UpdateEsignDocumentRequest,
  ): Promise<void>;
  abstract remove(id: string): Promise<void>;
}
