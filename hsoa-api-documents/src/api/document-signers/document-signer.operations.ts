import { CreateDocumentSignerRequest } from './input/create.document-signer.request';
import { CreateDocumentSignerResponse } from './output/create.document-signer.response';
import { GetDocumentSignerResponse } from './output/get.document-signer.response';
import { GetDocumentSignersResponse } from './output/get.document-signers.response';

export abstract class DocumentSignerOperations {
  abstract create(
    request: CreateDocumentSignerRequest,
  ): Promise<CreateDocumentSignerResponse>;

  abstract findAll(): Promise<GetDocumentSignersResponse>;

  abstract findOne(id: string): Promise<GetDocumentSignerResponse>;

  abstract findByPartyId(partyId: string): Promise<GetDocumentSignersResponse>;

  abstract remove(id: string): Promise<void>;
}
