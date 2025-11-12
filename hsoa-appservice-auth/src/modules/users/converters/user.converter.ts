import { AuthUserEntity } from '../entities/user.entity';
import { User } from '@hsoa/hsoa-api-auth';

export function convertUserEntity(entity: AuthUserEntity): User {
  // Exclude password from the model
  const { password, ...rest } = entity;

  return { ...rest };
}

export function convertUserEntities(entities: AuthUserEntity[]): User[] {
  return entities.map((e) => convertUserEntity(e));
}
