import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { GetUsersResponse } from '../api/users/output/get.users.response';
import { GetUserResponse } from '../api/users/output/get.user.response';
import { CreateUserRequest } from '../api/users/input/create.user.request';
import { UpdateUserRequest } from '../api/users/input/update.user.request';
import { firstValueFrom } from 'rxjs';
import { UserOperations } from '../api/users/user.operations';
import express from 'express';

@Injectable()
export class UserClient implements UserOperations {
  constructor(private readonly http: HttpService) {}

  async create(request: CreateUserRequest, res: express.Response): Promise<void> {
    const response = await firstValueFrom(
      this.http.post<void>('/api/v1/auth/users', request),
    );

    const location = response.headers['location'];
    if (!location) throw new Error('Missing Location header');

    const id: string = location.split('/')?.pop();
    if (!id) throw new Error('Could not parse ID from Location header');

    return;
  }

  async findAll(): Promise<GetUsersResponse> {
    return this.getData<GetUsersResponse>('/api/v1/auth/users');
  }

  async findOne(id: string): Promise<GetUserResponse> {
    return this.getData<GetUserResponse>(`/api/v1/auth/users/${id}`);
  }

  async update(id: string, request: UpdateUserRequest): Promise<void> {
    await firstValueFrom(
      this.http.patch<void>(`/api/v1/auth/users/${id}`, request),
    );
  }

  async remove(id: string): Promise<void> {
    await firstValueFrom(this.http.delete<void>(`/api/v1/auth/users/${id}`));
  }

  private async getData<T>(url: string): Promise<T> {
    const response = await firstValueFrom(this.http.get<T>(url));
    return response.data;
  }
}
