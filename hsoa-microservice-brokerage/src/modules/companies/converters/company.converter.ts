import { CompanyEntity } from '../entities/company.entity';
import { Company } from '@hsoa/hsoa-api-brokerage';

export function convertCompanyEntity(entity: CompanyEntity): Company {
  const { parent: entityParent, ...rest } = entity;

  let parentCompany: Company | undefined = undefined;

  if (entityParent) {
    parentCompany = convertCompanyEntity(entityParent);
  }

  return { parent: parentCompany, ...rest };
}

export function convertCompanyEntities(entities: CompanyEntity[]): Company[] {
  return entities.map((e) => {
    return convertCompanyEntity(e);
  });
}

function test() {}
