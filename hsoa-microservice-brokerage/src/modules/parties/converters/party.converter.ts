import { Injectable } from '@nestjs/common';
import { User } from '@hsoa/hsoa-api-auth';
import { PartyEntity } from '../entities/party.entity';
import { CreatePartyRequest, Party } from '@hsoa/hsoa-api-brokerage';

@Injectable()
export class PartyConverter {
  convertToModel(input: PartyEntity): Party {
    const { ...rest } = input;

    return {
      ...rest,
    };
  }

  convertManyToModels(input: PartyEntity[]): Party[] {
    return input.map((e) => this.convertToModel(e));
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
