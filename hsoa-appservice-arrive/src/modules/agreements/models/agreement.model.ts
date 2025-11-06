import { Buyer } from './buyer.model';
import { Transaction } from './transaction.model';

export class Agreement {
  transaction: Transaction;
  buyer: Buyer;
  startDate: Date;
  endDate: Date;
  state: string;
  commission: number;
  additionalTerms?: string;
}
