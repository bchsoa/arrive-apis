import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { GetCompaniesResponse } from '../api/companies/output/get.companies.response';
import { firstValueFrom } from 'rxjs';
import { CompanyOperations } from '../api/companies/company.operations';
import { CreateCompanyRequest } from '../api/companies/input/create.company.request';

@Injectable()
export class CompanyClient implements CompanyOperations {
  constructor(private readonly http: HttpService) {}

  async create(request: CreateCompanyRequest): Promise<string> {
    // POST request returns Observable<AxiosResponse<T>>
    const response = await firstValueFrom(
      this.http.post<void>('/api/v1/brokerages/companies', request),
    );

    // TODO get rid of this ignore
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const location = response.headers['location'];
    if (!location) throw new Error('Missing Location header');

    // TODO get rid of these ignores
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment,@typescript-eslint/no-unsafe-call,@typescript-eslint/no-unsafe-member-access
    const id: string = location.split('/')?.pop();
    if (!id) throw new Error('Could not parse ID from Location header');

    return id;
  }

  async findAll(): Promise<GetCompaniesResponse> {
    return this.getData<GetCompaniesResponse>('/api/v1/brokerages/companies');
  }

  private async getData<T>(url: string): Promise<T> {
    const response = await firstValueFrom(this.http.get<T>(url));
    return response.data;
  }
}
