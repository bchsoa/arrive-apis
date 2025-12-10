import { Buyer } from '../models/buyer.model';
import { User } from '@hsoa/hsoa-api-auth';

export function convertUserToBuyer(user: User, userId: string): Buyer {
  const buyer = new Buyer();
  buyer.id = userId;
  buyer.firstName = user.firstName ?? '';
  buyer.middleName = user.middleName;
  buyer.lastName = user.lastName ?? '';
  buyer.email = user.email;
  buyer.phone = user.phone ?? '';

  // Parse address from user profile if available
  if (user.profile?.address) {
    const addressParts = parseAddress(user.profile.address);
    buyer.addressOne = addressParts.addressOne;
    buyer.addressTwo = addressParts.addressTwo;
    buyer.city = addressParts.city;
    buyer.state = addressParts.state;
    buyer.postalCode = addressParts.postalCode;
  } else {
    console.log('No profile or address found for user:', user.id);
  }

  buyer.coBuyers = [];
  return buyer;
}

interface AddressParts {
  addressOne?: string;
  addressTwo?: string;
  city?: string;
  state?: string;
  postalCode?: string;
}

function parseAddress(address: string): AddressParts {
  // Expected format: "1111 1st st, Suite 1, Wichita, Kansas 67205"
  // or: "1111 1st st, Wichita, Kansas 67205"

  const parts: AddressParts = {};

  // Split by comma to get segments
  const segments = address.split(',').map((s) => s.trim());

  if (segments.length === 0) {
    return parts;
  }

  // First segment is always addressOne
  parts.addressOne = segments[0];

  // If we have at least 2 segments, process the rest
  if (segments.length >= 2) {
    // The last segment typically has format "City State ZIP" or "State ZIP"
    const lastSegment = segments[segments.length - 1];

    // Try to extract ZIP code (5-6 digits or 5+4 format with hyphen)
    // More flexible pattern to handle malformed ZIPs
    const zipMatch = lastSegment.match(/\b(\d{5,6}(?:-\d{4})?)\b/);
    if (zipMatch) {
      parts.postalCode = zipMatch[1];

      // Remove the ZIP from the last segment to get state
      const withoutZip = lastSegment.replace(zipMatch[0], '').trim();

      // Split by whitespace to separate city and state
      const tokens = withoutZip.split(/\s+/).filter((t) => t.length > 0);

      if (tokens.length > 0) {
        // Last token(s) should be state
        parts.state = tokens[tokens.length - 1];

        // If there are tokens before the state, they're part of city
        if (tokens.length > 1 && segments.length === 2) {
          // Only 2 segments: "address, city state zip"
          parts.city = tokens.slice(0, -1).join(' ');
        }
      }
    }

    // If we have 3+ segments, second-to-last is the city
    if (segments.length >= 3) {
      parts.city = segments[segments.length - 2];
    }

    // If we have 4+ segments, middle ones are addressTwo
    if (segments.length >= 4) {
      const middleSegments = segments.slice(1, segments.length - 2);
      parts.addressTwo = middleSegments.join(', ');
    }
  }

  return parts;
}
