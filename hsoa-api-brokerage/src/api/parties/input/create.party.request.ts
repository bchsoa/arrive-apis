import { PartyType } from '../party-type.enum';

export class CreatePartyRequest {
  brokerageTransactionId?: string;
  userId!: string;
  partyType!: PartyType;
  verified?: boolean;
  enabled?: boolean;
}
