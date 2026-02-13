import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CreateClientRequest,
  CreateClientResponse,
  GetClientsResponse,
} from '@hsoa/hsoa-api-consumer';
import { ClientEntity } from './entities/client.entity';
import { ClientConverter } from './converter/clients.converter';
import { Injectable, BadRequestException } from '@nestjs/common';
import { AuthContextService } from '@hsoa/hsoa-library-auth';

@Injectable()
export class ClientsService {
  constructor(
    @InjectRepository(ClientEntity)
    private clientRepository: Repository<ClientEntity>,
    private readonly authContextService: AuthContextService,
    private readonly clientConverter: ClientConverter,
  ) {}

  async findAll(): Promise<GetClientsResponse> {
    const clients: ClientEntity[] = await this.clientRepository.find();
    const response = new GetClientsResponse();
    response.clients = this.clientConverter.convertManyToModels(clients);
    return response;
  }

  async save(request: CreateClientRequest): Promise<CreateClientResponse> {
    const user = this.authContextService.getUser();

    if (!user || !user.sub) {
      throw new BadRequestException(
        'Current user not found in authentication context',
      );
    }

    const client = new ClientEntity();
    client.userId = request.userId;
    client.createdBy = user.id;
    await this.clientRepository.save(client);
    const response = new CreateClientResponse();
    response.id = client.id;
    return response;
  }
}
