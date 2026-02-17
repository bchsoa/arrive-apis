import { Injectable } from '@nestjs/common';
import { CompanyLicense } from '@hsoa/hsoa-api-brokerage';
import { CompanyLicenseEntity } from '../entities/company-license.entity';

@Injectable()
export class CompanyLicenseConverter {
  convertToModel(input: CompanyLicenseEntity): CompanyLicense {
    return {
      id: input.id,
      licenseNumber: input.licenseNumber,
      licenseState: input.licenseState,
      licenseName: input.licenseName,
      licenseDescription: input.licenseDescription,
      active: input.active,
      deactivatedAt: input.deactivatedAt,
      deactivatedBy: input.deactivatedBy,
      createdBy: input.createdBy,
      createdAt: input.createdAt,
      updatedAt: input.updatedAt,
      deletedAt: input.deletedAt,
      deleted: input.deleted,
    };
  }
}
