import { ClientTransaction } from '@hsoa/hsoa-api-consumer';
import { ClientTransactionEntity } from '../entities/client-transaction.entity';
import { convertClientEntity } from '../../clients/converter/clients.converter';

export function convertClientTransactionEntity(
  entity: ClientTransactionEntity,
): ClientTransaction {
  const clientTransaction = new ClientTransaction();
  clientTransaction.id = entity.id;
  //clientTransaction.globalTransactionId = entity.global_transaction_id;
  if (entity.client) {
    //TODO: Do I need the if statement if it's required
    clientTransaction.client = convertClientEntity(entity.client);
  }
  //clientTransaction.clientId = entity.client;
  clientTransaction.createdAt = entity.createdAt;
  clientTransaction.updatedAt = entity.updatedAt;
  clientTransaction.deletedAt = entity.deletedAt;
  clientTransaction.deleted = entity.deleted;
  return clientTransaction;
}

export function convertClientTransactionEntities(
  entities: ClientTransactionEntity[],
): ClientTransaction[] {
  return entities.map((e) => {
    return convertClientTransactionEntity(e);
  });
}
