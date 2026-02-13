import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { AuthUserEntity } from './entities/user.entity';
import { UserProfileEntity } from './entities/user-profile.entity';
import { UserConverter } from './converters/user.converter';

@Module({
  imports: [TypeOrmModule.forFeature([AuthUserEntity, UserProfileEntity])],
  controllers: [UsersController],
  providers: [UsersService, UserConverter],
  exports: [UsersService],
})
export class UsersModule {}
