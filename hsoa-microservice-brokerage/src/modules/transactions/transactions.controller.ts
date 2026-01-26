import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UseInterceptors,
} from '@nestjs/common';
import {
  CreateBrokerageTransactionRequest,
  UpdateBrokerageTransactionRequest,
  UpdateDraftBrokerageTransactionRequest,
  CreateBrokerageTransactionResponse,
  GetBrokerageTransactionResponse,
  GetBrokerageTransactionsResponse,
  BrokerageTransactionOperations,
} from '@hsoa/hsoa-api-brokerage';
import { LocationHeaderInterceptor } from '@hsoa/hsoa-library-commons';
import { TransactionsService } from './transactions.service';

@Controller('/api/v1/brokerages/transactions')
export class TransactionsController implements BrokerageTransactionOperations {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Post()
  @HttpCode(201)
  @UseInterceptors(
    new LocationHeaderInterceptor('/api/v1/brokerages/transactions'),
  )
  async create(
    @Body() request: CreateBrokerageTransactionRequest,
  ): Promise<CreateBrokerageTransactionResponse> {
    return await this.transactionsService.create(request);
  }

  @Get()
  async findAll(
    @Query('agentUserId') agentUserId?: string,
    @Query('envelopeId') envelopeId?: string,
  ): Promise<GetBrokerageTransactionsResponse> {
    if (envelopeId) {
      return await this.transactionsService.findByEnvelopeId(envelopeId);
    }
    return await this.transactionsService.findAll(agentUserId);
  }

  @Get(':id')
  async findOne(
    @Param('id') id: string,
  ): Promise<GetBrokerageTransactionResponse> {
    return await this.transactionsService.findOne(id);
  }

  @Patch(':id')
  @HttpCode(204)
  async update(
    @Param('id') id: string,
    @Body() request: UpdateBrokerageTransactionRequest,
  ): Promise<void> {
    await this.transactionsService.update(id, request);
  }

  @Patch(':id/draft')
  @HttpCode(204)
  async updateDraft(
    @Param('id') id: string,
    @Body() request: UpdateDraftBrokerageTransactionRequest,
  ): Promise<void> {
    await this.transactionsService.updateDraft(id, request);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id') id: string): Promise<void> {
    await this.transactionsService.remove(id);
  }
}
