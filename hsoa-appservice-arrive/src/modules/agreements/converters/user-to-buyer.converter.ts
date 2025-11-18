import { Buyer } from '../models/buyer.model';
import { User } from '@hsoa/hsoa-api-auth';

export function convertUserToBuyer(user: User, userId: string): Buyer {
  const buyer = new Buyer();
  buyer.id = userId;
  buyer.firstName = user.firstName;
  buyer.middleName = user.middleName;
  buyer.lastName = user.lastName;
  buyer.email = user.email;
  buyer.phone = user.phone;
  buyer.coBuyers = [];
  return buyer;
}
