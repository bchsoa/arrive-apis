export class Party {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  isPrimary: boolean;
  partyType: string;
  license: string;
  verified: boolean = true;
  enabled: boolean = true;
  createdBy: string;
  createdAt: Date;
  updatedBy: string;
  updatedAt: Date;
  deletedAt?: Date;
  deleted: boolean = false;
}
