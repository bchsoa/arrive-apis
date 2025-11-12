import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CreateClientTransactionRequest,
  CreateClientTransactionResponse,
  GetClientTransactionsResponse,
} from '@hsoa/hsoa-api-consumer';
import { ClientTransactionEntity } from './entities/client-transaction.entity';
import { convertClientTransactionEntities } from './converter/client-transactions.converter';

@Injectable()
export class ClientTransactionsService {
  constructor(
    @InjectRepository(ClientTransactionEntity)
    private clientTransactionRepository: Repository<ClientTransactionEntity>,
  ) {}

  async findAll(): Promise<GetClientTransactionsResponse> {
    const clientTransactions: ClientTransactionEntity[] =
      await this.clientTransactionRepository.find();
    const response = new GetClientTransactionsResponse();
    response.clientTransactions =
      convertClientTransactionEntities(clientTransactions);
    return response;
  }

  async save(
    request: CreateClientTransactionRequest,
  ): Promise<CreateClientTransactionResponse> {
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
    clientTransaction.createdBy = 'localtesting'; //TODO: Replace with real user ID from auth
    await this.clientTransactionRepository.save(clientTransaction);
    const response = new CreateClientTransactionResponse();
    response.id = clientTransaction.id;
    return response;
  }
}
