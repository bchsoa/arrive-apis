import { Injectable } from '@nestjs/common';
import { OfficeEntity } from '../entities/office.entity';
import { Company, Office } from '@hsoa/hsoa-api-brokerage';
import { CompanyConverter } from '../../companies/converters/company.converter';

@Injectable()
export class OfficeConverter {
  constructor(private readonly companyConverter: CompanyConverter) {}

  convertToModel(input: OfficeEntity): Office {
    const { company: entityParentCompany, ...rest } = input;

    let parentCompany: Company | undefined = undefined;

    if (entityParentCompany) {
      parentCompany = this.companyConverter.convertToModel(entityParentCompany);
    }

    return { company: parentCompany, ...rest };
  }

  convertManyToModels(input: OfficeEntity[]): Office[] {
    return input.map((e) => this.convertToModel(e));
  }
}
