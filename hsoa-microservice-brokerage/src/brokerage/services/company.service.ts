import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CompanyEntity } from '../entities/company.entity';
import {
  CreateCompanyRequest,
  CreateCompanyResponse,
  GetCompaniesResponse,
  Company,
} from '@hsoa/hsoa-api-brokerage';

@Injectable()
export class CompanyService {
  constructor(
    @InjectRepository(CompanyEntity)
    private companyRepository: Repository<CompanyEntity>,
  ) {}

  async findAll(): Promise<GetCompaniesResponse> {
    const companies: CompanyEntity[] = await this.companyRepository.find();
    const response = new GetCompaniesResponse();
    response.companies = companies.map((c: CompanyEntity): Company => {
      const company = new Company();
      company.id = c.id;
      company.name = c.name;
      company.address = c.address;
      company.enabled = c.enabled;
      return company;
    });

    return response;
  }

  async save(request: CreateCompanyRequest): Promise<CreateCompanyResponse> {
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
