import { Party } from './party.model';

export class Transaction {
  id: string;
  parties: Party[];
  address: string;
  closedDate: Date;
  closedReason: string;
  status: string;
  createdBy: string;
  createdAt: Date;
  updatedBy: string;
  updatedAt: Date;
  deletedAt?: Date;
  deleted: boolean = false;
}
