import { CompanyEntity } from '../entities/company.entity';
import { Company, CompanyLicense } from '@hsoa/hsoa-api-brokerage';
import { convertCompanyLicenseEntityToModel } from './company-license.converter';

export function convertCompanyEntityToModel(input: CompanyEntity): Company {
  const { parent: entityParent, companyLicenses, ...rest } = input;

  let parentCompany: Company | undefined = undefined;

  if (entityParent) {
    parentCompany = convertCompanyEntityToModel(entityParent);
  }

  // Get the first active license (should only be one due to unique constraint)
  const activeLicense: CompanyLicense | undefined = companyLicenses?.[0]
    ? convertCompanyLicenseEntityToModel(companyLicenses[0])
    : undefined;

  return { parent: parentCompany, activeLicense, ...rest };
}

export function convertCompanyEntitiesToModels(
  input: CompanyEntity[],
): Company[] {
  return input.map((e) => {
    return convertCompanyEntityToModel(e);
  });
}
