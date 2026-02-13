import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import {
  CreatePartyRequest,
  UpdatePartyRequest,
  CreatePartyResponse,
  GetPartiesResponse,
  GetPartyResponse,
  TransactionStatus,
  DeletePartiesRequest,
} from '@hsoa/hsoa-api-brokerage';
import { PartyEntity } from './entities/party.entity';
import { PartyConverter } from './converters/party.converter';

@Injectable()
export class PartiesService {
  constructor(
    @InjectRepository(PartyEntity)
    private partyRepository: Repository<PartyEntity>,
    private readonly partyConverter: PartyConverter,
  ) {}

  async create(request: CreatePartyRequest): Promise<CreatePartyResponse> {
    if (!request.userId) {
      throw new Error('userId is required for party creation');
    }

    const party = new PartyEntity();
    party.createdBy = 'system';
    party.userId = request.userId;
    party.partyType = request.partyType;
    party.firstName = request.firstName;
    party.lastName = request.lastName;
    party.address1 = request.address1;
    party.address2 = request.address2;
    party.city = request.city;
    party.state = request.state;
    party.postalCode = request.postalCode;
    party.verified = request.verified ?? true;
    party.enabled = request.enabled ?? true;

    // Note: transaction relationship would be set if brokerageTransactionId is provided
    // For now, we're keeping it simple without loading the transaction

    await this.partyRepository.save(party);

    const response = new CreatePartyResponse();
    response.id = party.id;
    return response;
  }

  async findAll(): Promise<GetPartiesResponse> {
    const parties: PartyEntity[] = await this.partyRepository.find({
      relations: ['transaction'],
    });
    const response = new GetPartiesResponse();
    response.parties = this.partyConverter.convertManyToModels(parties);
    return response;
  }

  async findByTransactionId(
    transactionId: string,
  ): Promise<GetPartiesResponse> {
    const parties: PartyEntity[] = await this.partyRepository.find({
      where: { transaction: { id: transactionId } },
      relations: ['transaction'],
    });

    const response = new GetPartiesResponse();
    response.parties = this.partyConverter.convertManyToModels(parties);
    return response;
  }

  async findOne(id: string): Promise<GetPartyResponse> {
    const party = await this.partyRepository.findOne({
      where: { id },
      relations: ['transaction'],
    });

    if (!party) {
      throw new NotFoundException(`Party with ID ${id} not found`);
    }

    const response = new GetPartyResponse();
    response.party = this.partyConverter.convertToModel(party);
    return response;
  }

  async update(
    request: UpdatePartyRequest,
    entityManager?: EntityManager,
  ): Promise<void> {
    const repo = entityManager
      ? entityManager.getRepository(PartyEntity)
      : this.partyRepository;

    const party = await repo.findOne({
      where: { id: request.id },
      relations: ['transaction'],
    });

    if (!party) {
      throw new NotFoundException(`Party with ID ${request.id} not found`);
    }

    // check if party person details can be updated based on transaction state
    if (party.transaction.status === TransactionStatus.DRAFT) {
      if (request.email !== undefined) party.email = request.email;
      if (request.partyType !== undefined) party.partyType = request.partyType;
      if (request.firstName !== undefined) party.firstName = request.firstName;
      if (request.lastName !== undefined) party.lastName = request.lastName;
      if (request.address1 !== undefined) party.address1 = request.address1;
      if (request.address2 !== undefined) party.address2 = request.address2;
      if (request.city !== undefined) party.city = request.city;
      if (request.state !== undefined) party.state = request.state;
      if (request.postalCode !== undefined)
        party.postalCode = request.postalCode;
    }

    if (request.verified !== undefined) party.verified = request.verified;
    if (request.enabled !== undefined) party.enabled = request.enabled;

    await repo.save(party);
  }

  async remove(id: string): Promise<void> {
    const party = await this.partyRepository.findOne({ where: { id } });

    if (!party) {
      throw new NotFoundException(`Party with ID ${id} not found`);
    }

    party.deleted = true;
    party.deletedAt = new Date();
    await this.partyRepository.save(party);
  }

  /**
   * Hard deletes multiple parties by their IDs in a single query
   */
  async delete(
    request: DeletePartiesRequest,
    entityManager?: EntityManager,
  ): Promise<number> {
    if (!request.ids || request.ids.length === 0) {
      return 0;
    }

    const repo = entityManager
      ? entityManager.getRepository(PartyEntity)
      : this.partyRepository;

    const result = await repo.delete(request.ids);

    return result.affected ?? 0;
  }
}
