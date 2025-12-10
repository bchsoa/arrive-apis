import { Column, Entity, OneToOne } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';
import { UserProfileEntity } from './user-profile.entity';

@Entity('auth_users')
export class AuthUserEntity extends BaseEntity {
  @Column()
  provider: string;

  @Column({ unique: true })
  username: string;

  @Column()
  password: string; // bcrypt hash

  @Column({ nullable: true })
  firstName?: string;

  @Column({ nullable: true })
  middleName?: string;

  @Column({ nullable: true })
  lastName?: string;

  @Column({ nullable: true })
  displayName?: string;

  @Column({ unique: true })
  email: string;

  @Column({ nullable: true })
  phone?: string;

  @Column()
  sourceSystem: string;

  @Column({ nullable: true })
  sub?: string;

  @Column({ default: false })
  verified: boolean;

  @Column({ default: true })
  enabled: boolean;

  @OneToOne(() => UserProfileEntity, (profile) => profile.user)
  profile: UserProfileEntity;
}
