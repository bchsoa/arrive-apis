import { Transaction } from '../transaction.model';
import { Buyer } from '../buyer.model';

export class CreateAgreementResponse {
  transaction: Transaction;
  buyer: Buyer;
}
