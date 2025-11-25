import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CreatePartyRequest,
  UpdatePartyRequest,
  CreatePartyResponse,
  GetPartiesResponse,
  GetPartyResponse,
} from '@hsoa/hsoa-api-brokerage';
import { PartyEntity } from './entities/party.entity';
import {
  convertPartyEntity,
  convertPartyEntities,
} from './converters/party.converter';

@Injectable()
export class PartiesService {
  constructor(
    @InjectRepository(PartyEntity)
    private partyRepository: Repository<PartyEntity>,
  ) {}

  async create(request: CreatePartyRequest): Promise<CreatePartyResponse> {
    if (!request.userId) {
      throw new Error('userId is required for party creation');
    }

    const party = new PartyEntity();
    party.createdBy = 'system'; // TODO: Replace with actual user context
    party.userId = request.userId;
    party.partyType = request.partyType;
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
    response.parties = convertPartyEntities(parties);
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
    response.parties = convertPartyEntities(parties);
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
    response.party = convertPartyEntity(party);
    return response;
  }

  async update(id: string, request: UpdatePartyRequest): Promise<void> {
    const party = await this.partyRepository.findOne({ where: { id } });

    if (!party) {
      throw new NotFoundException(`Party with ID ${id} not found`);
    }

    if (request.userId !== undefined) party.userId = request.userId;
    if (request.partyType !== undefined) party.partyType = request.partyType;
    if (request.verified !== undefined) party.verified = request.verified;
    if (request.enabled !== undefined) party.enabled = request.enabled;

    await this.partyRepository.save(party);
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
}
