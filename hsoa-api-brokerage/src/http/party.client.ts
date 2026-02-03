import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { DeletePartiesRequest } from '../api/parties/input/delete.parties.request';
import { PartyOperations } from '../api/parties/party.operations';
import { CreatePartyRequest } from '../api/parties/input/create.party.request';
import { UpdatePartyRequest } from '../api/parties/input/update.party.request';
import { CreatePartyResponse } from '../api/parties/output/create.party.response';
import { GetPartiesResponse } from '../api/parties/output/get.parties.response';
import { GetPartyResponse } from '../api/parties/output/get.party.response';
import { ConfigService } from '@hsoa/hsoa-library-config';

@Injectable()
export class PartyClient extends PartyOperations {
  private readonly serviceUrl: string;

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {
    super();
    this.serviceUrl = this.config.getServiceUrl('brokerage');
  }

  async create(request: CreatePartyRequest): Promise<CreatePartyResponse> {
    const response = await firstValueFrom(
      this.http.post<void>(
        `${this.serviceUrl}/api/v1/brokerages/parties`,
        request,
      ),
    );

    const location = response.headers['location'] as string | undefined;
    if (!location) {
      throw new Error('Missing Location header in response');
    }

    const id = this.extractIdFromLocation(location);
    const result = new CreatePartyResponse();
    result.id = id;
    return result;
  }

  async findAll(): Promise<GetPartiesResponse> {
    return this.getData<GetPartiesResponse>(
      `${this.serviceUrl}/api/v1/brokerages/parties`,
    );
  }

  async findByTransactionId(
    transactionId: string,
  ): Promise<GetPartiesResponse> {
    return this.getData<GetPartiesResponse>(
      `${this.serviceUrl}/api/v1/brokerages/parties/transaction/${transactionId}`,
    );
  }

  async findOne(id: string): Promise<GetPartyResponse> {
    return this.getData<GetPartyResponse>(
      `${this.serviceUrl}/api/v1/brokerages/parties/${id}`,
    );
  }

  async update(id: string, request: UpdatePartyRequest): Promise<void> {
    await firstValueFrom(
      this.http.patch<void>(
        `${this.serviceUrl}/api/v1/brokerages/parties/${id}`,
        request,
      ),
    );
  }

  async remove(id: string): Promise<void> {
    await firstValueFrom(
      this.http.delete<void>(
        `${this.serviceUrl}/api/v1/brokerages/parties/${id}`,
      ),
    );
  }

  async delete(request: DeletePartiesRequest): Promise<void> {
    await firstValueFrom(
      this.http.post<void>(
        `${this.serviceUrl}/api/v1/brokerages/parties/delete`,
        request,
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
