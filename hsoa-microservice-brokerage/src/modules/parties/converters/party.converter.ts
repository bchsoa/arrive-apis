import { PartyEntity } from '../entities/party.entity';
import { Party } from '@hsoa/hsoa-api-brokerage';

export function convertPartyEntity(entity: PartyEntity): Party {
  // Extract transaction relationship to avoid circular references
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { transaction, agent, ...rest } = entity;

  return {
    ...rest,
    brokerageTransactionId: transaction?.id,
  };
}

export function convertPartyEntities(entities: PartyEntity[]): Party[] {
  return entities.map((e) => convertPartyEntity(e));
}
