import { Transaction } from '../models/transaction.model';
import { GetBrokerageTransactionResponse } from '@hsoa/hsoa-api-brokerage';

export function convertTransaction(
  input: GetBrokerageTransactionResponse,
): Transaction | undefined | null {
  if (!input) {
    return null;
  }
  return new Transaction();
}
