export class Buyer {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  addressOne: string;
  addressTwo?: string;
  city: string;
  state: string;
  postalCode: string;
  coBuyers: Buyer[];
}
