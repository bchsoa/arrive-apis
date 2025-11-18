import { PartyType } from './party-type.enum';

export class Party {
  id!: string;
  createdBy!: string;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt?: Date;
  deleted!: boolean;
  brokerageTransactionId?: string;
  userId?: string;
  agentId?: string;
  partyType!: PartyType;
  verified!: boolean;
  enabled!: boolean;
}
