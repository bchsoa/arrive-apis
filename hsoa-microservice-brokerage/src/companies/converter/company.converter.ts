import { CompanyEntity } from '../entities/company.entity';
import { Company } from '@hsoa/hsoa-api-brokerage';

export function convertCompanyEntity(entity: CompanyEntity): Company {
  const company = new Company();
  company.id = entity.id;
  if (entity.parent) {
    company.parent = convertCompanyEntity(entity.parent);
  }
  company.name = entity.name;
  company.address = entity.address;
  company.enabled = entity.enabled;
  company.createdAt = entity.createdAt;
  company.updatedAt = entity.updatedAt;
  company.deletedAt = entity.deletedAt;
  company.deleted = entity.deleted;
  return company;
}

export function convertCompanyEntities(entities: CompanyEntity[]): Company[] {
  return entities.map((e) => {
    return convertCompanyEntity(e);
  });
}
