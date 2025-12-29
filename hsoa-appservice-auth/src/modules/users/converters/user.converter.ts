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
  const userProfile = new UserProfile();
  userProfile.id = entity.id;
  userProfile.createdBy = entity.createdBy;
  userProfile.createdAt = entity.createdAt;
  userProfile.updatedAt = entity.updatedAt;
  userProfile.deleted = entity.deleted;
  userProfile.deletedAt = entity.deletedAt;
  userProfile.address1 = entity.address1;
  userProfile.address2 = entity.address2;
  userProfile.city = entity.city;
  userProfile.state = entity.state;
  userProfile.postalCode = entity.postalCode;
  userProfile.preferredUsername = entity.preferredUsername;
  userProfile.gender = entity.gender;
  userProfile.birthday = entity.birthday;
  userProfile.website = entity.website;
  userProfile.locale = entity.locale;
  userProfile.profile = entity.profile;
  userProfile.picture = entity.picture;
  return userProfile;
}

export function convertUserEntities(entities: AuthUserEntity[]): User[] {
  return entities.map((e) => convertUserEntity(e));
}
