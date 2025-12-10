import { GetUsersResponse } from './output/get.users.response';
import { GetUserResponse } from './output/get.user.response';
import { CreateUserRequest } from './input/create.user.request';
import { CreateUserResponse } from './output/create.user.response';
import { UpdateUserRequest } from './input/update.user.request';

export abstract class UserOperations {
  abstract create(request: CreateUserRequest): Promise<CreateUserResponse>;
  abstract findAll(): Promise<GetUsersResponse>;
  abstract findOne(id: string): Promise<GetUserResponse>;
  abstract findByEmail(email: string): Promise<GetUserResponse>;
  abstract findBySub(sub: string): Promise<GetUserResponse>;
  abstract findOrProvisionBySub(
    sub: string,
    email: string,
    provider?: string,
  ): Promise<GetUserResponse>;
  abstract update(id: string, request: UpdateUserRequest): Promise<void>;
  abstract remove(id: string): Promise<void>;
}
