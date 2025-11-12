import { Controller, Get, Post, Body, Res } from '@nestjs/common';
import express from 'express';
import {
  ClientOperations,
  CreateClientRequest,
  CreateClientResponse,
} from '@hsoa/hsoa-api-consumer';
import { ClientsService } from './clients.service';

@Controller('/api/v1/consumers/clients')
export class ClientsController implements ClientOperations {
  constructor(private readonly clientService: ClientsService) {}

  @Get()
  findAll() {
    return this.clientService.findAll();
  }

  @Post()
  async create(
    @Body() request: CreateClientRequest,
    @Res() res: express.Response,
  ) {
    const response: CreateClientResponse =
      await this.clientService.save(request);

    return res
      .status(201)
      .location(`/api/v1/consumers/clients/${response.id}`)
      .send();
  }
}
