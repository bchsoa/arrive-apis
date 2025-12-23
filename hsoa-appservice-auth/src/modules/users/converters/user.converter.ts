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
  return new UserProfile(
    entity.id,
    entity.createdBy,
    entity.createdAt,
    entity.updatedAt,
    entity.deleted,
    entity.deletedAt,
    entity.address1,
    entity.address2,
    entity.city,
    entity.state,
    entity.postalCode,
    entity.preferredUsername,
    entity.gender,
    entity.birthday,
    entity.website,
    entity.locale,
    entity.profile,
    entity.picture,
  );
}

export function convertUserEntities(entities: AuthUserEntity[]): User[] {
  return entities.map((e) => convertUserEntity(e));
}
