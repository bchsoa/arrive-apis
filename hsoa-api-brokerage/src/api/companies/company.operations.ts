import { GetCompaniesResponse } from './output/get.companies.response';
import { CreateCompanyRequest } from './input/create.company.request';
import express from 'express';

export abstract class CompanyOperations {
  abstract findAll(): Promise<GetCompaniesResponse>;
  abstract create(request: CreateCompanyRequest, res: express.Response);
}
