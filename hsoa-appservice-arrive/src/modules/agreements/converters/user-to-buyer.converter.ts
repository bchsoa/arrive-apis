import { Buyer } from '../models/buyer.model';
import { User } from '@hsoa/hsoa-api-auth';

export function convertUserToBuyer(
  user: User,
  userId: string,
  signedAt?: Date,
  tcpaConsentGiven: boolean = false,
): Buyer {
  const buyer = new Buyer();
  buyer.id = userId;
  buyer.firstName = user.firstName ?? '';
  buyer.middleName = user.middleName;
  buyer.lastName = user.lastName ?? '';
  buyer.email = user.email;
  buyer.phone = user.phone ?? '';

  // Parse address from user profile if available
  if (user.profile) {
    buyer.addressOne = user.profile.address1;
    buyer.addressTwo = user.profile.address2;
    buyer.city = user.profile.city;
    buyer.state = user.profile.state;
    buyer.postalCode = user.profile.postalCode;
  } else {
    console.log('No profile found for user:', user.id);
  }

  buyer.coBuyers = [];
  buyer.signedAt = signedAt;
  buyer.tcpaConsentGiven = tcpaConsentGiven;
  return buyer;
}
