import { Buyer } from '../models/buyer.model';
import { GetPartyResponse } from '@hsoa/hsoa-api-brokerage';

export function convertBuyer(
  input: GetPartyResponse,
): Buyer | undefined | null {
  if (!input) {
    return null;
  }

  return new Buyer();
}
