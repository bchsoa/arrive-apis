import { CreateCompanyRequest } from './input/create.company.request';
import { CreateCompanyResponse } from './output/create.company.response';
import { GetCompaniesResponse } from './output/get.companies.response';
import { GetCompanyResponse } from './output/get.company.response';

export abstract class CompanyOperations {
  abstract create(
    request: CreateCompanyRequest,
  ): Promise<CreateCompanyResponse>;
  abstract findAll(): Promise<GetCompaniesResponse>;
  abstract findOne(id: string): Promise<GetCompanyResponse>;
  abstract update(id: string, request: CreateCompanyRequest): Promise<void>;
  abstract remove(id: string): Promise<void>;
}
