import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { BrokerageTransactionOperations } from '../api/transactions/brokerage-transaction.operations';
import { CreateBrokerageTransactionRequest } from '../api/transactions/input/create.brokerage-transaction.request';
import { UpdateBrokerageTransactionRequest } from '../api/transactions/input/update.brokerage-transaction.request';
import { UpdateDraftBrokerageTransactionRequest } from '../api/transactions/input/update-draft.brokerage-transaction.request';
import { CreateBrokerageTransactionResponse } from '../api/transactions/output/create.brokerage-transaction.response';
import { GetBrokerageTransactionsResponse } from '../api/transactions/output/get.brokerage-transactions.response';
import { GetBrokerageTransactionResponse } from '../api/transactions/output/get.brokerage-transaction.response';
import { ConfigService } from '@hsoa/hsoa-library-config';

@Injectable()
export class BrokerageTransactionClient extends BrokerageTransactionOperations {
  private readonly serviceUrl: string;

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {
    super();
    this.serviceUrl = this.config.getServiceUrl('brokerage');
  }

  async create(
    request: CreateBrokerageTransactionRequest,
  ): Promise<CreateBrokerageTransactionResponse> {
    const response = await firstValueFrom(
      this.http.post<void>(
        `${this.serviceUrl}/api/v1/brokerages/transactions`,
        request,
      ),
    );

    const location = response.headers['location'] as string | undefined;
    if (!location) {
      throw new Error('Missing Location header in response');
    }

    const id = this.extractIdFromLocation(location);
    const result = new CreateBrokerageTransactionResponse();
    result.id = id;
    return result;
  }

  async findAll(
    agentUserId?: string,
    envelopeId?: string,
  ): Promise<GetBrokerageTransactionsResponse> {
    let url = `${this.serviceUrl}/api/v1/brokerages/transactions`;
    if (envelopeId) {
      url += `?envelopeId=${encodeURIComponent(envelopeId)}`;
    } else if (agentUserId) {
      url += `?agentUserId=${encodeURIComponent(agentUserId)}`;
    }
    return this.getData<GetBrokerageTransactionsResponse>(url);
  }

  async findOne(id: string): Promise<GetBrokerageTransactionResponse> {
    return this.getData<GetBrokerageTransactionResponse>(
      `${this.serviceUrl}/api/v1/brokerages/transactions/${id}`,
    );
  }

  async update(
    id: string,
    request: UpdateBrokerageTransactionRequest,
  ): Promise<void> {
    await firstValueFrom(
      this.http.patch<void>(
        `${this.serviceUrl}/api/v1/brokerages/transactions/${id}`,
        request,
      ),
    );
  }

  async updateDraft(
    id: string,
    request: UpdateDraftBrokerageTransactionRequest,
  ): Promise<void> {
    await firstValueFrom(
      this.http.patch<void>(
        `${this.serviceUrl}/api/v1/brokerages/transactions/${id}/draft`,
        request,
      ),
    );
  }

  async remove(id: string): Promise<void> {
    await firstValueFrom(
      this.http.delete<void>(
        `${this.serviceUrl}/api/v1/brokerages/transactions/${id}`,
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
