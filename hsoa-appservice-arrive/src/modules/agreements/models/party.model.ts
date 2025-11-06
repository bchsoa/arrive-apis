export class Party {
  id: string;
  partyType: string;
  verified: boolean = true;
  enabled: boolean = true;
  createdBy: string;
  createdAt: Date;
  updatedBy: string;
  updatedAt: Date;
  deletedAt?: Date;
  deleted: boolean = false;
}
