import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { GetUsersResponse } from '../api/users/output/get.users.response';
import { GetUserResponse } from '../api/users/output/get.user.response';
import { CreateUserRequest } from '../api/users/input/create.user.request';
import { CreateUserResponse } from '../api/users/output/create.user.response';
import { UpdateUserRequest } from '../api/users/input/update.user.request';
import { firstValueFrom } from 'rxjs';
import { UserOperations } from '../api/users/user.operations';
import { ConfigService } from '@hsoa/hsoa-library-config';

@Injectable()
export class UserClient extends UserOperations {
  private readonly serviceUrl: string;

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {
    super();
    this.serviceUrl = this.config.getServiceUrl('auth');
  }

  async create(request: CreateUserRequest): Promise<CreateUserResponse> {
    const response = await firstValueFrom(
      this.http.post<void>(`${this.serviceUrl}/api/v1/auth/users`, request),
    );

    const location = response.headers['location'] as string | undefined;
    if (!location) {
      throw new Error('Missing Location header in response');
    }

    const id = this.extractIdFromLocation(location);
    const result = new CreateUserResponse();
    result.id = id;
    return result;
  }

  async findAll(): Promise<GetUsersResponse> {
    return this.getData<GetUsersResponse>(
      `${this.serviceUrl}/api/v1/auth/users`,
    );
  }

  async findOne(id: string): Promise<GetUserResponse> {
    return this.getData<GetUserResponse>(
      `${this.serviceUrl}/api/v1/auth/users/${id}`,
    );
  }

  async findByEmail(email: string): Promise<GetUserResponse> {
    return this.getData<GetUserResponse>(
      `${this.serviceUrl}/api/v1/auth/users/email/${encodeURIComponent(email)}`,
    );
  }

  async findBySub(sub: string): Promise<GetUserResponse> {
    return this.getData<GetUserResponse>(
      `${this.serviceUrl}/api/v1/auth/users/sub/${encodeURIComponent(sub)}`,
    );
  }

  async findOrProvisionBySub(
    sub: string,
    email: string,
    provider: string = 'cognito',
  ): Promise<GetUserResponse> {
    const params = new URLSearchParams({
      email: email,
      provider: provider,
    });
    return this.getData<GetUserResponse>(
      `${this.serviceUrl}/api/v1/auth/users/sub/${encodeURIComponent(sub)}/provision?${params.toString()}`,
    );
  }

  async update(id: string, request: UpdateUserRequest): Promise<void> {
    await firstValueFrom(
      this.http.patch<void>(
        `${this.serviceUrl}/api/v1/auth/users/${id}`,
        request,
      ),
    );
  }

  async remove(id: string): Promise<void> {
    await firstValueFrom(
      this.http.delete<void>(`${this.serviceUrl}/api/v1/auth/users/${id}`),
    );
  }

  private async getData<T>(url: string): Promise<T> {
    const response = await firstValueFrom(this.http.get<T>(url));
    return response.data;
  }

  private extractIdFromLocation(location: string): string {
    const id = location.split('/').pop();
    if (!id) {
      throw new Error('Could not parse ID from Location header');
    }
    return id;
  }
}
