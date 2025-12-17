import { AuthUserEntity } from '../entities/user.entity';
import { UserProfileEntity } from '../entities/user-profile.entity';
import { User, UserProfile } from '@hsoa/hsoa-api-auth';

export function convertUserEntity(entity: AuthUserEntity): User {
  // Exclude password from the model for security
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password, profile, ...rest } = entity;

  const user: User = {
    ...rest,
    profile: profile ? convertUserProfileEntity(profile) : undefined,
  };

  return user;
}

export function convertUserProfileEntity(
  entity: UserProfileEntity,
): UserProfile {
  return {
    id: entity.id,
    createdBy: entity.createdBy,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
    deletedAt: entity.deletedAt,
    deleted: entity.deleted,
    address: entity.address ?? undefined,
    preferredUsername: entity.preferredUsername,
    gender: entity.gender,
    birthday: entity.birthday,
    website: entity.website,
    locale: entity.locale,
    profile: entity.profile,
    picture: entity.picture,
  };
}

export function convertUserEntities(entities: AuthUserEntity[]): User[] {
  return entities.map((e) => convertUserEntity(e));
}
