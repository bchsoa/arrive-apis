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
import { CompanyConverter } from './converters/company.converter';

@Injectable()
export class CompaniesService {
  constructor(
    @InjectRepository(CompanyEntity)
    private companyRepository: Repository<CompanyEntity>,
    private readonly companyConverter: CompanyConverter,
  ) {}

  async findAll(): Promise<GetCompaniesResponse> {
    const companies: CompanyEntity[] = await this.companyRepository
      .createQueryBuilder('company')
      .leftJoinAndSelect(
        'company.companyLicenses',
        'license',
        'license.active = :active',
        { active: true },
      )
      .getMany();

    const response = new GetCompaniesResponse();
    response.companies = this.companyConverter.convertManyToModels(companies);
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
    company.address1 = request.address1;
    company.address2 = request.address2;
    company.city = request.city;
    company.state = request.state;
    company.postalCode = request.postalCode;
    company.enabled = request.enabled ?? false;
    await this.companyRepository.save(company);
    const response = new CreateCompanyResponse();
    response.id = company.id;
    return response;
  }

  async findOne(id: string): Promise<GetCompanyResponse> {
    const company = await this.companyRepository
      .createQueryBuilder('company')
      .leftJoinAndSelect('company.parent', 'parent')
      .leftJoinAndSelect(
        'company.companyLicenses',
        'license',
        'license.active = :active',
        { active: true },
      )
      .where('company.id = :id', { id })
      .getOne();

    if (!company) {
      throw new NotFoundException(`Company with ID ${id} not found`);
    }

    const response = new GetCompanyResponse();
    response.company = this.companyConverter.convertToModel(company);
    return response;
  }

  async update(id: string, request: CreateCompanyRequest): Promise<void> {
    const company = await this.companyRepository.findOne({ where: { id } });

    if (!company) {
      throw new NotFoundException(`Company with ID ${id} not found`);
    }

    if (request.name !== undefined) company.name = request.name;
    if (request.address1 !== undefined) company.address1 = request.address1;
    if (request.address2 !== undefined) company.address2 = request.address2;
    if (request.city !== undefined) company.city = request.city;
    if (request.state !== undefined) company.state = request.state;
    if (request.postalCode !== undefined)
      company.postalCode = request.postalCode;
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
