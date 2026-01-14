import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  UseInterceptors,
} from '@nestjs/common';
import {
  CreateBrokerageTransactionDocumentRequest,
  UpdateBrokerageTransactionDocumentRequest,
  CreateBrokerageTransactionDocumentResponse,
  GetBrokerageTransactionDocumentResponse,
  GetBrokerageTransactionDocumentsResponse,
  BrokerageTransactionDocumentOperations,
} from '@hsoa/hsoa-api-brokerage';
import { LocationHeaderInterceptor } from '@hsoa/hsoa-library-commons';
import { TransactionDocumentsService } from './transaction-documents.service';

@Controller('/api/v1/brokerages/transaction-documents')
export class TransactionDocumentsController
  implements BrokerageTransactionDocumentOperations
{
  constructor(
    private readonly transactionDocumentsService: TransactionDocumentsService,
  ) {}

  @Post()
  @HttpCode(201)
  @UseInterceptors(
    new LocationHeaderInterceptor('/api/v1/brokerages/transaction-documents'),
  )
  async create(
    @Body() request: CreateBrokerageTransactionDocumentRequest,
  ): Promise<CreateBrokerageTransactionDocumentResponse> {
    return await this.transactionDocumentsService.create(request);
  }

  @Get()
  async findAll(): Promise<GetBrokerageTransactionDocumentsResponse> {
    return await this.transactionDocumentsService.findAll();
  }

  @Get('transaction/:transactionId')
  async findByTransactionId(
    @Param('transactionId') transactionId: string,
  ): Promise<GetBrokerageTransactionDocumentsResponse> {
    return await this.transactionDocumentsService.findByTransactionId(
      transactionId,
    );
  }

  @Get(':id')
  async findOne(
    @Param('id') id: string,
  ): Promise<GetBrokerageTransactionDocumentResponse> {
    return await this.transactionDocumentsService.findOne(id);
  }

  @Patch(':id')
  @HttpCode(204)
  async update(
    @Param('id') id: string,
    @Body() request: UpdateBrokerageTransactionDocumentRequest,
  ): Promise<void> {
    await this.transactionDocumentsService.update(id, request);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id') id: string): Promise<void> {
    await this.transactionDocumentsService.remove(id);
  }
}
