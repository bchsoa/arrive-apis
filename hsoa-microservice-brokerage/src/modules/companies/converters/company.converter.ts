import { CompanyEntity } from '../entities/company.entity';
import { Company } from '@hsoa/hsoa-api-brokerage';

export function convertCompanyEntity(input: CompanyEntity): Company {
  const { parent: entityParent, ...rest } = input;

  let parentCompany: Company | undefined = undefined;

  if (entityParent) {
    parentCompany = convertCompanyEntity(entityParent);
  }

  return { parent: parentCompany, ...rest };
}

export function convertCompanyEntities(input: CompanyEntity[]): Company[] {
  return input.map((e) => {
    return convertCompanyEntity(e);
  });
}
