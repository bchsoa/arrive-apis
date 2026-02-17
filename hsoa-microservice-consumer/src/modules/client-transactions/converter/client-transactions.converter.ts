import { Injectable } from '@nestjs/common';
import { ClientTransaction } from '@hsoa/hsoa-api-consumer';
import { ClientTransactionEntity } from '../entities/client-transaction.entity';
import { ClientConverter } from '../../clients/converter/clients.converter';

@Injectable()
export class ClientTransactionConverter {
  constructor(private readonly clientConverter: ClientConverter) {}

  convertToModel(entity: ClientTransactionEntity): ClientTransaction {
    const clientTransaction = new ClientTransaction();
    clientTransaction.id = entity.id;
    //clientTransaction.globalTransactionId = entity.global_transaction_id;
    if (entity.client) {
      //TODO: Do I need the if statement if it's required
      clientTransaction.client = this.clientConverter.convertToModel(
        entity.client,
      );
    }
    //clientTransaction.clientId = entity.client;
    clientTransaction.createdAt = entity.createdAt;
    clientTransaction.updatedAt = entity.updatedAt;
    clientTransaction.deletedAt = entity.deletedAt;
    clientTransaction.deleted = entity.deleted;
    return clientTransaction;
  }

  convertManyToModels(
    entities: ClientTransactionEntity[],
  ): ClientTransaction[] {
    return entities.map((e) => this.convertToModel(e));
  }
}
