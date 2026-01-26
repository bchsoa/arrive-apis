import { CreateBrokerageTransactionRequest } from './input/create.brokerage-transaction.request';
import { UpdateBrokerageTransactionRequest } from './input/update.brokerage-transaction.request';
import { CreateBrokerageTransactionResponse } from './output/create.brokerage-transaction.response';
import { GetBrokerageTransactionResponse } from './output/get.brokerage-transaction.response';
import { GetBrokerageTransactionsResponse } from './output/get.brokerage-transactions.response';

export abstract class BrokerageTransactionOperations {
  abstract create(
    request: CreateBrokerageTransactionRequest,
  ): Promise<CreateBrokerageTransactionResponse>;
  abstract findAll(
    agentUserId?: string,
    envelopeId?: string,
  ): Promise<GetBrokerageTransactionsResponse>;
  abstract findOne(id: string): Promise<GetBrokerageTransactionResponse>;
  abstract update(
    id: string,
    request: UpdateBrokerageTransactionRequest,
  ): Promise<void>;
  abstract remove(id: string): Promise<void>;
}
