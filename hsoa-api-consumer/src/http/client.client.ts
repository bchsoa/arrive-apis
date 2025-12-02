import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { GetClientsResponse } from '../api/clients/output/get.clients.response';
import { firstValueFrom } from 'rxjs';
import { ClientOperations } from '../api/clients/client.operations';
import { CreateClientRequest } from '../api/clients/input/create.client.request';

@Injectable()
export class ClientClient implements ClientOperations {
  // eslint-disable-next-line no-unused-vars
  constructor(private readonly http: HttpService) {}

  async create(request: CreateClientRequest): Promise<string> {
    // POST request returns Observable<AxiosResponse<T>>
    const response = await firstValueFrom(
      this.http.post<void>('/api/v1/consumers/clients', request),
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

  async findAll(): Promise<GetClientsResponse> {
    return this.getData<GetClientsResponse>('/api/v1/consumers/clients');
  }

  private async getData<T>(url: string): Promise<T> {
    const response = await firstValueFrom(this.http.get<T>(url));
    return response.data;
  }
}
