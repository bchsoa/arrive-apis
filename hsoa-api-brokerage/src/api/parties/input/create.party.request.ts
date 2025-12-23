import { PartyType } from '../party-type.enum';

export class CreatePartyRequest {
  brokerageTransactionId?: string;
  userId?: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  address1?: string;
  address2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  partyType!: PartyType;
  verified?: boolean;
  enabled?: boolean;
}
