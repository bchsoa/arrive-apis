import { GetClientsResponse } from './output/get.clients.response';
import { CreateClientRequest } from './input/create.client.request';
import express from 'express';

export abstract class ClientOperations {
  abstract findAll(): Promise<GetClientsResponse>;
  abstract create(request: CreateClientRequest, res: express.Response);
}
