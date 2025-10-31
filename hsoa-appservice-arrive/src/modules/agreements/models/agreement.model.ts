import { Buyer } from './buyer.model';
import { Transaction } from './transaction.model';

export class Agreement {
  transaction: Transaction;
  buyer: Buyer;
}
