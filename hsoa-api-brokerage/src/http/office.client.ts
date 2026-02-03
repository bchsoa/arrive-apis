import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { GetOfficesResponse } from '../api/offices/output/get.offices.response';
import { GetOfficeResponse } from '../api/offices/output/get.office.response';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { OfficeOperations } from '../api/offices/office.operations';

@Injectable()
export class OfficeClient extends OfficeOperations {
  private readonly serviceUrl: string;

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {
    super();
    this.serviceUrl = this.config.getServiceUrl('brokerage');
  }

  async findAll(parentCompanyId: string): Promise<GetOfficesResponse> {
    const url = `${this.serviceUrl}/api/v1/brokerages/companies/${parentCompanyId}/offices`;
    return this.getData<GetOfficesResponse>(url);
  }

  async findOne(
    parentCompanyId: string,
    id: string,
  ): Promise<GetOfficeResponse> {
    return this.getData<GetOfficeResponse>(
      `${this.serviceUrl}/api/v1/brokerages/companies/${parentCompanyId}/offices/${id}`,
    );
  }

  private async getData<T>(url: string): Promise<T> {
    const response = await firstValueFrom(this.http.get<T>(url));
    return response.data;
  }
}
