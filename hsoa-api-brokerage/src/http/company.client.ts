import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { CompanyOperations } from '../api/companies/company.operations';
import { CreateCompanyRequest } from '../api/companies/input/create.company.request';
import { GetCompaniesResponse } from '../api/companies/output/get.companies.response';
import { CreateCompanyResponse } from '../api/companies/output/create.company.response';
import { GetCompanyResponse } from '../api/companies/output/get.company.response';
import { ConfigService } from '@hsoa/hsoa-library-config';

@Injectable()
export class CompanyClient extends CompanyOperations {
  private readonly serviceUrl: string;

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {
    super();
    this.serviceUrl = this.config.getServiceUrl('brokerage');
  }

  async create(request: CreateCompanyRequest): Promise<CreateCompanyResponse> {
    const response = await firstValueFrom(
      this.http.post<void>(
        `${this.serviceUrl}/api/v1/brokerages/companies`,
        request,
      ),
    );

    const location = response.headers['location'] as string | undefined;
    if (!location) {
      throw new Error('Missing Location header in response');
    }

    const id = this.extractIdFromLocation(location);
    const result = new CreateCompanyResponse();
    result.id = id;
    return result;
  }

  async findAll(): Promise<GetCompaniesResponse> {
    return this.getData<GetCompaniesResponse>(
      `${this.serviceUrl}/api/v1/brokerages/companies`,
    );
  }

  async findOne(id: string): Promise<GetCompanyResponse> {
    return this.getData<GetCompanyResponse>(
      `${this.serviceUrl}/api/v1/brokerages/companies/${id}`,
    );
  }

  async update(id: string, request: CreateCompanyRequest): Promise<void> {
    await firstValueFrom(
      this.http.patch<void>(
        `${this.serviceUrl}/api/v1/brokerages/companies/${id}`,
        request,
      ),
    );
  }

  async remove(id: string): Promise<void> {
    await firstValueFrom(
      this.http.delete<void>(
        `${this.serviceUrl}/api/v1/brokerages/companies/${id}`,
      ),
    );
  }

  private async getData<T>(url: string): Promise<T> {
    const response = await firstValueFrom(this.http.get<T>(url));
    return response.data;
  }

  private extractIdFromLocation(location: string): string {
    const parts = location.split('/');
    const id = parts[parts.length - 1];
    if (!id) {
      throw new Error('Could not parse ID from Location header');
    }
    return id;
  }
}
