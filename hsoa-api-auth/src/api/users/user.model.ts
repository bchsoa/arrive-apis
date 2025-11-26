import { UserProfile } from './user-profile.model';

export class User {
  id!: string;
  createdBy!: string;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt?: Date;
  deleted!: boolean;
  provider!: string;
  username!: string;
  // password is intentionally excluded from the model for security
  firstName!: string;
  middleName?: string;
  lastName!: string;
  displayName?: string;
  email!: string;
  phone!: string;
  sourceSystem!: string;
  sub?: string;
  verified!: boolean;
  enabled!: boolean;
  profile?: UserProfile;
}
