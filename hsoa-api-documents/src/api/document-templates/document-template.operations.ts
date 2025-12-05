import { CreateDocumentTemplateRequest } from './input/create.document-template.request';
import { CreateDocumentTemplateResponse } from './output/create.document-template.response';
import { GetDocumentTemplateResponse } from './output/get.document-template.response';
import { GetDocumentTemplatesResponse } from './output/get.document-templates.response';

export abstract class DocumentTemplateOperations {
  abstract create(
    request: CreateDocumentTemplateRequest,
  ): Promise<CreateDocumentTemplateResponse>;
  abstract findAll(): Promise<GetDocumentTemplatesResponse>;
  abstract findOne(id: string): Promise<GetDocumentTemplateResponse>;
  abstract findByDocumentTypeCode(
    documentTypeCode: string,
  ): Promise<GetDocumentTemplateResponse>;
  abstract remove(id: string): Promise<void>;
}
