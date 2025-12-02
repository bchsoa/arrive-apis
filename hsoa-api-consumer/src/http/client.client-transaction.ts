import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { GetClientTransactionsResponse } from '../api/client-transactions/output/get.client-transactions.response';
import { firstValueFrom } from 'rxjs';
import { ClientTransactionOperations } from '../api/client-transactions/client-transaction.operations';
import { CreateClientTransactionRequest } from '../api/client-transactions/input/create.client-transaction.request';

@Injectable()
export class ClientClientTransaction implements ClientTransactionOperations {
  // eslint-disable-next-line no-unused-vars
  constructor(private readonly http: HttpService) {}

  async create(request: CreateClientTransactionRequest): Promise<string> {
    // POST request returns Observable<AxiosResponse<T>>
    const response = await firstValueFrom(
      this.http.post<void>('/api/v1/consumers/client-transactions', request),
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

  async findAll(): Promise<GetClientTransactionsResponse> {
    return this.getData<GetClientTransactionsResponse>(
      '/api/v1/consumers/client-transactions',
    );
  }

  private async getData<T>(url: string): Promise<T> {
    const response = await firstValueFrom(this.http.get<T>(url));
    return response.data;
  }
}
