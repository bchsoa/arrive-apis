export class Company {
  id: string;
  name: string;
  parent?: Company;
  address?: string;
  enabled: boolean;
}
