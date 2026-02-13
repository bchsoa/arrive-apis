import { Injectable } from '@nestjs/common';
import { AuthUserEntity } from '../entities/user.entity';
import { UserProfileEntity } from '../entities/user-profile.entity';
import { User, UserProfile } from '@hsoa/hsoa-api-auth';

@Injectable()
export class UserConverter {
  convertToModel(entity: AuthUserEntity): User {
    // Exclude password from the model for security
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, profile, ...rest } = entity;

    const user: User = {
      ...rest,
      profile: profile ? this.convertProfileToModel(profile) : undefined,
    };

    return user;
  }

  convertManyToModels(entities: AuthUserEntity[]): User[] {
    return entities.map((e) => this.convertToModel(e));
  }

  private convertProfileToModel(entity: UserProfileEntity): UserProfile {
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
}
