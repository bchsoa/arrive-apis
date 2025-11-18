import { AuthUserEntity } from '../entities/user.entity';
import { User } from '@hsoa/hsoa-api-auth';

export function convertUserEntity(entity: AuthUserEntity): User {
  // Exclude password from the model for security
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password, ...rest } = entity;
  return rest;
}

export function convertUserEntities(entities: AuthUserEntity[]): User[] {
  return entities.map((e) => convertUserEntity(e));
}
