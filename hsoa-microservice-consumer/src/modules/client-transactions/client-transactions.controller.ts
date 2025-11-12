import { Controller, Get, Post, Body, Res } from '@nestjs/common';
import express from 'express';
import {
  ClientTransactionOperations,
  CreateClientTransactionRequest,
  CreateClientTransactionResponse,
} from '@hsoa/hsoa-api-consumer';
import { ClientTransactionsService } from './client-transactions.service';

@Controller('/api/v1/consumers/client-transactions')
export class ClientTransactionsController
  implements ClientTransactionOperations
{
  constructor(
    private readonly clientTransactionsService: ClientTransactionsService,
  ) {}

  @Get()
  findAll() {
    return this.clientTransactionsService.findAll();
  }

  @Post()
  async create(
    @Body() request: CreateClientTransactionRequest,
    @Res() res: express.Response,
  ) {
    const response: CreateClientTransactionResponse =
      await this.clientTransactionsService.save(request);

    return res
      .status(201)
      .location(`/api/v1/consumers/client-transactions/${response.id}`)
      .send();
  }
}
