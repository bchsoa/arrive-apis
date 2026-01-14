import { CreateBrokerageTransactionDocumentRequest } from './input/create.brokerage-transaction-document.request';
import { UpdateBrokerageTransactionDocumentRequest } from './input/update.brokerage-transaction-document.request';
import { CreateBrokerageTransactionDocumentResponse } from './output/create.brokerage-transaction-document.response';
import { GetBrokerageTransactionDocumentResponse } from './output/get.brokerage-transaction-document.response';
import { GetBrokerageTransactionDocumentsResponse } from './output/get.brokerage-transaction-documents.response';

export abstract class BrokerageTransactionDocumentOperations {
  abstract create(
    request: CreateBrokerageTransactionDocumentRequest,
  ): Promise<CreateBrokerageTransactionDocumentResponse>;

  abstract findAll(): Promise<GetBrokerageTransactionDocumentsResponse>;

  abstract findByTransactionId(
    transactionId: string,
  ): Promise<GetBrokerageTransactionDocumentsResponse>;

  abstract findOne(
    id: string,
  ): Promise<GetBrokerageTransactionDocumentResponse>;

  abstract update(
    id: string,
    request: UpdateBrokerageTransactionDocumentRequest,
  ): Promise<void>;

  abstract remove(id: string): Promise<void>;
}
