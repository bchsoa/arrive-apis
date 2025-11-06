import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CreateCompanyRequest,
  CreateCompanyResponse,
  GetCompaniesResponse,
} from '@hsoa/hsoa-api-brokerage';
import { CompanyEntity } from './entities/company.entity';
import { convertCompanyEntities } from './converters/company.converter';

@Injectable()
export class CompaniesService {
  constructor(
    @InjectRepository(CompanyEntity)
    private companyRepository: Repository<CompanyEntity>,
  ) {}

  async findAll(): Promise<GetCompaniesResponse> {
    const companies: CompanyEntity[] = await this.companyRepository.find();
    const response = new GetCompaniesResponse();
    response.companies = convertCompanyEntities(companies);
    return response;
  }

  async save(request: CreateCompanyRequest): Promise<CreateCompanyResponse> {
    if (request.parentId) {
      // verify this parent exists
      const exists = await this.companyRepository.existsBy({
        id: request.parentId,
      });

      if (!exists) {
        // throw an error here
      }
    }

    const company = new CompanyEntity();
    company.name = request.name;
    company.address = request.address;
    company.enabled = request.enabled ?? false;
    await this.companyRepository.save(company);
    const response = new CreateCompanyResponse();
    response.id = company.id;
    return response;
  }
}
