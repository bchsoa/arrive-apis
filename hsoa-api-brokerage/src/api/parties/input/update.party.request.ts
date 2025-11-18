import { PartyType } from '../party-type.enum';

export class UpdatePartyRequest {
  brokerageTransactionId?: string;
  userId?: string;
  partyType?: PartyType;
  verified?: boolean;
  enabled?: boolean;
}
