import { GetUsersResponse } from './output/get.users.response';
import { GetUserResponse } from './output/get.user.response';
import { CreateUserRequest } from './input/create.user.request';
import { UpdateUserRequest } from './input/update.user.request';
import express from 'express';

export abstract class UserOperations {
  abstract findAll(): Promise<GetUsersResponse>;
  abstract findOne(id: string): Promise<GetUserResponse>;
  abstract create(request: CreateUserRequest, res: express.Response): Promise<void>;
  abstract update(id: string, request: UpdateUserRequest): Promise<void>;
  abstract remove(id: string): Promise<void>;
}
