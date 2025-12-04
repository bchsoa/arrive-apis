import { GetClientTransactionsResponse } from './output/get.client-transactions.response';
import { CreateClientTransactionRequest } from './input/create.client-transaction.request';
import express from 'express';

export abstract class ClientTransactionOperations {
  abstract findAll(): Promise<GetClientTransactionsResponse>;
  abstract create(
    _request: CreateClientTransactionRequest,
    _res: express.Response,
  );
}
