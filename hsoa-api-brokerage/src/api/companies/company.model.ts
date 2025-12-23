export class Company {
  id!: string;
  name: string;
  parent?: Company;
  address1?: string;
  address2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  enabled: boolean = false;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt?: Date | undefined;
  deleted: boolean = false;
}
