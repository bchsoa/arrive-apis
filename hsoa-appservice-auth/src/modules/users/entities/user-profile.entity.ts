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
  address1?: string;

  @Column({ nullable: true })
  address2?: string;

  @Column({ nullable: true })
  city?: string;

  @Column({ nullable: true })
  state?: string;

  @Column({ nullable: true })
  postalCode?: string;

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
