import { CreateDocumentTypeRequest } from './input/create.document-type.request';
import { UpdateDocumentTypeRequest } from './input/update.document-type.request';
import { CreateDocumentTypeResponse } from './output/create.document-type.response';
import { GetDocumentTypeResponse } from './output/get.document-type.response';
import { GetDocumentTypesResponse } from './output/get.document-types.response';

export abstract class DocumentTypeOperations {
  abstract create(
    request: CreateDocumentTypeRequest,
  ): Promise<CreateDocumentTypeResponse>;
  abstract findAll(): Promise<GetDocumentTypesResponse>;
  abstract findOne(id: string): Promise<GetDocumentTypeResponse>;
  abstract findByDocumentTypeCode(
    documentTypeCode: string,
  ): Promise<GetDocumentTypeResponse>;
  abstract update(
    id: string,
    request: UpdateDocumentTypeRequest,
  ): Promise<void>;
  abstract remove(id: string): Promise<void>;
}
