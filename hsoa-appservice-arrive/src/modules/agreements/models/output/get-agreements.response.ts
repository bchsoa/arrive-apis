import { Transaction } from '../transaction.model';
import { Buyer } from '../buyer.model';

export class GetAgreementsResponse {
  transaction: Transaction;
  buyer: Buyer;
}
