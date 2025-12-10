export class UserProfile {
  id!: string;
  createdBy!: string;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt?: Date;
  deleted!: boolean;
  address?: string;
  preferredUsername?: string;
  gender?: string;
  birthday?: Date;
  website?: string;
  locale?: string;
  profile?: string;
  picture?: string;
}
