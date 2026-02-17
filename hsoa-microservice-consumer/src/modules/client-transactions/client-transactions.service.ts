import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CreateClientTransactionRequest,
  CreateClientTransactionResponse,
  GetClientTransactionsResponse,
} from '@hsoa/hsoa-api-consumer';
import { ClientTransactionEntity } from './entities/client-transaction.entity';
import { ClientTransactionConverter } from './converter/client-transactions.converter';
import { AuthContextService } from '@hsoa/hsoa-library-auth';

@Injectable()
export class ClientTransactionsService {
  constructor(
    @InjectRepository(ClientTransactionEntity)
    private clientTransactionRepository: Repository<ClientTransactionEntity>,
    private readonly authContextService: AuthContextService,
    private readonly clientTransactionConverter: ClientTransactionConverter,
  ) {}

  async findAll(): Promise<GetClientTransactionsResponse> {
    const clientTransactions: ClientTransactionEntity[] =
      await this.clientTransactionRepository.find();
    const response = new GetClientTransactionsResponse();
    response.clientTransactions =
      this.clientTransactionConverter.convertManyToModels(clientTransactions);
    return response;
  }

  async save(
    request: CreateClientTransactionRequest,
  ): Promise<CreateClientTransactionResponse> {
    const user = this.authContextService.getUser();

    if (!user || !user.sub) {
      throw new BadRequestException(
        'Current user not found in authentication context',
      );
    }

    if (request.clientId) {
      //TODO: Do I need this since clientID is required
      const exists = await this.clientTransactionRepository.existsBy({
        id: request.clientId,
      });

      if (!exists) {
        // throw an error here
      }
    }

    const clientTransaction = new ClientTransactionEntity();
    //clientTransaction.global_transaction_id = request.globalTransactionId; //TODO: add in when global_transactions table created
    //clientTransaction.client = request.clientId;
    clientTransaction.createdBy = user.id;
    await this.clientTransactionRepository.save(clientTransaction);
    const response = new CreateClientTransactionResponse();
    response.id = clientTransaction.id;
    return response;
  }
}
