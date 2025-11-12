import { ClientTransaction } from '../client-transactions/client-transaction.model';

export class Client {
  id!: string;
  userId?: string; //TODO: FK to auth DB and NOT Nullable
  transactions?: ClientTransaction[];
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt: Date | undefined;
  deleted: boolean = false;
}
