export class UserProfile {
  id!: string;
  createdBy!: string;
  createdAt!: Date;
  updatedAt!: Date;
  deleted!: boolean;
  deletedAt?: Date;
  address1?: string;
  address2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  preferredUsername?: string;
  gender?: string;
  birthday?: Date;
  website?: string;
  locale?: string;
  profile?: string;
  picture?: string;

  constructor(id: string, createdBy: string, createdAt: Date, updatedAt: Date, deleted: boolean, deletedAt?: Date, address1?: string, address2?: string, city?: string, state?: string, postalCode?: string, preferredUsername?: string, gender?: string, birthday?: Date, website?: string, locale?: string, profile?: string, picture?: string) {
    this.id = id;
    this.createdBy = createdBy;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
    this.deletedAt = deletedAt;
    this.deleted = deleted;
    this.address1 = address1;
    this.address2 = address2;
    this.city = city;
    this.state = state;
    this.postalCode = postalCode;
    this.preferredUsername = preferredUsername;
    this.gender = gender;
    this.birthday = birthday;
    this.website = website;
    this.locale = locale;
    this.profile = profile;
    this.picture = picture;
  }

  get streetAddress(): string | null {
    if (!this.address1) {
      return null;
    }
    return this.address2 ? `${this.address1}, ${this.address2}` : this.address1;
  }

  get cityStateZip(): string | null {
    if (!this.city || !this.state || !this.postalCode) {
      return null;
    }
    return `${this.city}, ${this.state} ${this.postalCode}`;
  }
}
