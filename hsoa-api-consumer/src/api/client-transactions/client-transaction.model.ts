import { Client } from '../clients/client.model';

export class ClientTransaction {
  id!: string;
  //globalTransactionId?: string; //TODO: FK to global_transactions
  client!: Client;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt: Date | undefined;
  deleted: boolean = false;
}
