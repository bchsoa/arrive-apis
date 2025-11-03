export class Company {
  id!: string;
  name: string;
  parent?: Company;
  address?: string;
  enabled: boolean = false;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt?: Date | undefined;
  deleted: boolean = false;
}
