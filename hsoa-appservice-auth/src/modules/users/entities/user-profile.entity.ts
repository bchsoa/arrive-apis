import { Column, Entity, JoinColumn, OneToOne } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';
import { AuthUserEntity } from './user.entity';

@Entity('user_profiles')
export class UserProfileEntity extends BaseEntity {
  @OneToOne(() => AuthUserEntity, (user) => user.profile)
  @JoinColumn({
    name: 'user_id',
    foreignKeyConstraintName: 'fk_user_profiles_user_id',
  })
  user: AuthUserEntity;

  @Column({ nullable: true })
  address?: string;

  @Column({ nullable: true })
  preferredUsername?: string;

  @Column({ nullable: true })
  gender?: string;

  @Column({ type: 'date', nullable: true })
  birthday?: Date;

  @Column({ nullable: true })
  website?: string;

  @Column({ nullable: true })
  locale?: string;

  @Column({ nullable: true })
  profile?: string;

  @Column({ nullable: true })
  picture?: string;
}
