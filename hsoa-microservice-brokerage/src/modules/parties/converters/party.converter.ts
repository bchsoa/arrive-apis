import { Injectable } from '@nestjs/common';
import { User } from '@hsoa/hsoa-api-auth';
import { PartyEntity } from '../entities/party.entity';
import { CreatePartyRequest, Party, PartyType } from '@hsoa/hsoa-api-brokerage';

export interface PartyConverterOptions {
  includeAgents?: boolean;
  includeBuyers?: boolean;
}

const AGENT_TYPES: PartyType[] = [
  PartyType.BUYER_AGENT,
  PartyType.SELLER_AGENT,
];
const BUYER_TYPES: PartyType[] = [PartyType.BUYER, PartyType.COBUYER];

@Injectable()
export class PartyConverter {
  convertToModel(input: PartyEntity): Party {
    const { ...rest } = input;
    return { ...rest };
  }

  convertManyToModels(
    input: PartyEntity[],
    options?: PartyConverterOptions,
  ): Party[] {
    const { includeAgents = true, includeBuyers = true } = options ?? {};

    const filtered = input.filter((e) => {
      if (AGENT_TYPES.includes(e.partyType) && !includeAgents) {
        return false;
      }
      return !(BUYER_TYPES.includes(e.partyType) && !includeBuyers);
    });

    return filtered.map((e) => this.convertToModel(e));
  }

  convertToEntity(input: Party): PartyEntity {
    const partyEntity = new PartyEntity();
    partyEntity.createdBy = 'system';
    partyEntity.userId = input.userId;
    partyEntity.partyType = input.partyType;
    partyEntity.email = input.email;
    partyEntity.firstName = input.firstName;
    partyEntity.lastName = input.lastName;
    partyEntity.address1 = input.address1;
    partyEntity.address2 = input.address2;
    partyEntity.city = input.city;
    partyEntity.state = input.state;
    partyEntity.postalCode = input.postalCode;
    partyEntity.phone = input.phone;
    partyEntity.verified = input.verified ?? true;
    partyEntity.enabled = input.enabled ?? true;
    return partyEntity;
  }

  convertCreateRequestToEntity(input: CreatePartyRequest): PartyEntity {
    const entity = new PartyEntity();
    entity.createdBy = 'system';
    entity.partyType = input.partyType;
    entity.email = input.email;
    entity.firstName = input.firstName;
    entity.lastName = input.lastName;
    entity.address1 = input.address1;
    entity.address2 = input.address2;
    entity.city = input.city;
    entity.state = input.state;
    entity.postalCode = input.postalCode;
    entity.phone = input.phone;
    entity.verified = input.verified ?? true;
    entity.enabled = input.enabled ?? true;
    return entity;
  }

  convertUserToEntity(input: User): PartyEntity {
    const entity = new PartyEntity();
    entity.email = input.email;
    entity.firstName = input.firstName ?? '';
    entity.lastName = input.lastName ?? '';
    entity.address1 = input.profile?.address1;
    entity.address2 = input.profile?.address2;
    entity.city = input.profile?.city;
    entity.state = input.profile?.state;
    entity.postalCode = input.profile?.postalCode;
    entity.phone = input.phone;
    entity.verified = true;
    entity.enabled = true;
    return entity;
  }
}
