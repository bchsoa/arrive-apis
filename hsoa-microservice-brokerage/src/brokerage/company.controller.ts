import { Body, Controller, Get, Post, Res } from '@nestjs/common';
import express from 'express';
import { CompanyService } from './services/company.service';
import {
  CreateCompanyRequest,
  CreateCompanyResponse,
  GetCompaniesResponse,
  CompanyOperations,
} from '@hsoa/hsoa-api-brokerage';

@Controller('/api/v1/brokerages/companies')
export class CompanyController implements CompanyOperations {
  constructor(private readonly companyService: CompanyService) {}

  @Get()
  async findAll(): Promise<GetCompaniesResponse> {
    return this.companyService.findAll();
  }

  @Post()
  async create(
    @Body() request: CreateCompanyRequest,
    @Res() res: express.Response,
  ) {
    const response: CreateCompanyResponse =
      await this.companyService.save(request);

    return res
      .status(201)
      .location(`/api/v1/brokerages/companies/${response.id}`)
      .send();
  }
}
