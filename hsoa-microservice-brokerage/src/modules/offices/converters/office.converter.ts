import { OfficeEntity } from '../entities/office.entity';
import { Company } from '@hsoa/hsoa-api-brokerage';
import { Office } from '@hsoa/hsoa-api-brokerage';
import { convertCompanyEntity } from '../../companies/converters/company.converter';

export function convertOfficeEntityToModel(input: OfficeEntity): Office {
  const { company: entityParentCompany, ...rest } = input;

  let parentCompany: Company | undefined = undefined;

  if (entityParentCompany) {
    parentCompany = convertCompanyEntity(entityParentCompany);
  }

  return { company: parentCompany, ...rest };
}

export function convertOfficeEntitiesToModels(input: OfficeEntity[]): Office[] {
  return input.map((officeEntity: OfficeEntity): Office => {
    return convertOfficeEntityToModel(officeEntity);
  });
}
