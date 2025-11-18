import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  UseInterceptors,
} from '@nestjs/common';
import {
  CreateCompanyRequest,
  CreateCompanyResponse,
  GetCompanyResponse,
  GetCompaniesResponse,
  CompanyOperations,
} from '@hsoa/hsoa-api-brokerage';
import { LocationHeaderInterceptor } from '@hsoa/hsoa-library-commons';
import { CompaniesService } from './companies.service';

@Controller('/api/v1/brokerages/companies')
export class CompaniesController implements CompanyOperations {
  constructor(private readonly companyService: CompaniesService) {}

  @Post()
  @HttpCode(201)
  @UseInterceptors(
    new LocationHeaderInterceptor('/api/v1/brokerages/companies'),
  )
  async create(
    @Body() request: CreateCompanyRequest,
  ): Promise<CreateCompanyResponse> {
    return await this.companyService.save(request);
  }

  @Get()
  async findAll(): Promise<GetCompaniesResponse> {
    return this.companyService.findAll();
  }

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<GetCompanyResponse> {
    return await this.companyService.findOne(id);
  }

  @Patch(':id')
  @HttpCode(204)
  async update(
    @Param('id') id: string,
    @Body() request: CreateCompanyRequest,
  ): Promise<void> {
    await this.companyService.update(id, request);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id') id: string): Promise<void> {
    await this.companyService.remove(id);
  }
}
