import { Injectable } from '@nestjs/common';
import { CompanyEntity } from '../entities/company.entity';
import { Company, CompanyLicense } from '@hsoa/hsoa-api-brokerage';
import { CompanyLicenseConverter } from './company-license.converter';

@Injectable()
export class CompanyConverter {
  constructor(
    private readonly companyLicenseConverter: CompanyLicenseConverter,
  ) {}

  convertToModel(input: CompanyEntity): Company {
    const { parent: entityParent, companyLicenses, ...rest } = input;

    let parentCompany: Company | undefined = undefined;

    if (entityParent) {
      parentCompany = this.convertToModel(entityParent);
    }

    const activeLicense: CompanyLicense | undefined = companyLicenses?.[0]
      ? this.companyLicenseConverter.convertToModel(companyLicenses[0])
      : undefined;

    return { parent: parentCompany, activeLicense, ...rest };
  }

  convertManyToModels(input: CompanyEntity[]): Company[] {
    return input.map((e) => this.convertToModel(e));
  }
}
