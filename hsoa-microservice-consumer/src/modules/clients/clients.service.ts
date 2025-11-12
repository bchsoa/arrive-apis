import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CreateClientRequest,
  CreateClientResponse,
  GetClientsResponse,
} from '@hsoa/hsoa-api-consumer';
import { ClientEntity } from './entities/client.entity';
import { convertClientEntities } from './converter/clients.converter';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ClientsService {
  constructor(
    @InjectRepository(ClientEntity)
    private clientRepository: Repository<ClientEntity>,
  ) {}

  async findAll(): Promise<GetClientsResponse> {
    const clients: ClientEntity[] = await this.clientRepository.find();
    const response = new GetClientsResponse();
    response.clients = convertClientEntities(clients);
    return response;
  }

  async save(request: CreateClientRequest): Promise<CreateClientResponse> {
    const client = new ClientEntity();
    client.userId = request.userId;
    client.createdBy = 'localtesting'; //TODO: Replace with real user ID from auth
    await this.clientRepository.save(client);
    const response = new CreateClientResponse();
    response.id = client.id;
    return response;
  }
}
