import { Injectable } from '@nestjs/common';
import { ClientEntity } from '../entities/client.entity';
import { Client } from '@hsoa/hsoa-api-consumer';

@Injectable()
export class ClientConverter {
  convertToModel(entity: ClientEntity): Client {
    const client = new Client();
    client.id = entity.id;
    client.userId = entity.userId;
    client.createdAt = entity.createdAt;
    client.updatedAt = entity.updatedAt;
    client.deletedAt = entity.deletedAt;
    client.deleted = entity.deleted;
    return client;
  }

  convertManyToModels(entities: ClientEntity[]): Client[] {
    return entities.map((e) => this.convertToModel(e));
  }
}
