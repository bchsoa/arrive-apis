export class User {
  id!: string;
  provider: string;
  username: string;
  // password is intentionally excluded from the model for security
  firstName: string;
  middleName?: string;
  lastName: string;
  displayName?: string;
  email: string;
  phone: string;
  sourceSystem: string;
  verified: boolean = false;
  enabled: boolean = true;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt?: Date | undefined;
  deleted: boolean = false;
}
