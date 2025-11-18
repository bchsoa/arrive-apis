import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CreateCompanyRequest,
  CreateCompanyResponse,
  GetCompaniesResponse,
  GetCompanyResponse,
} from '@hsoa/hsoa-api-brokerage';
import { CompanyEntity } from './entities/company.entity';
import {
  convertCompanyEntity,
  convertCompanyEntities,
} from './converters/company.converter';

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
        throw new NotFoundException(
          `Parent company with ID ${request.parentId} not found`,
        );
      }
    }

    const company = new CompanyEntity();
    company.createdBy = 'system'; // TODO: Replace with actual user context
    company.name = request.name;
    company.address = request.address;
    company.enabled = request.enabled ?? false;
    await this.companyRepository.save(company);
    const response = new CreateCompanyResponse();
    response.id = company.id;
    return response;
  }

  async findOne(id: string): Promise<GetCompanyResponse> {
    const company = await this.companyRepository.findOne({
      where: { id },
      relations: ['parent'],
    });

    if (!company) {
      throw new NotFoundException(`Company with ID ${id} not found`);
    }

    const response = new GetCompanyResponse();
    response.company = convertCompanyEntity(company);
    return response;
  }

  async update(id: string, request: CreateCompanyRequest): Promise<void> {
    const company = await this.companyRepository.findOne({ where: { id } });

    if (!company) {
      throw new NotFoundException(`Company with ID ${id} not found`);
    }

    if (request.name !== undefined) company.name = request.name;
    if (request.address !== undefined) company.address = request.address;
    if (request.enabled !== undefined) company.enabled = request.enabled;

    await this.companyRepository.save(company);
  }

  async remove(id: string): Promise<void> {
    const company = await this.companyRepository.findOne({ where: { id } });

    if (!company) {
      throw new NotFoundException(`Company with ID ${id} not found`);
    }

    company.deleted = true;
    company.deletedAt = new Date();
    await this.companyRepository.save(company);
  }
}
