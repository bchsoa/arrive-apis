import { PartyType } from './party-type.enum';

export class Party {
  id: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
  deleted: boolean;
  userId: string;
  agentId?: string;
  partyType: PartyType;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  address1?: string;
  address2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  verified: boolean;
  enabled: boolean;
}
