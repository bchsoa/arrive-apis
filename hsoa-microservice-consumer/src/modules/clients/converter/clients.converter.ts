import { ClientEntity } from '../entities/client.entity';
import { Client } from '@hsoa/hsoa-api-consumer';

export function convertClientEntity(entity: ClientEntity): Client {
  const client = new Client();
  client.id = entity.id;
  client.userId = entity.userId;
  client.createdAt = entity.createdAt;
  client.updatedAt = entity.updatedAt;
  client.deletedAt = entity.deletedAt;
  client.deleted = entity.deleted;
  return client;
}

export function convertClientEntities(entities: ClientEntity[]): Client[] {
  return entities.map((e) => {
    return convertClientEntity(e);
  });
}
