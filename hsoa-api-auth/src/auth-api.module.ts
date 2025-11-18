import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { UserClient } from './http/user.client';
import { ConfigModule } from '@hsoa/hsoa-library-config';

@Module({
  imports: [HttpModule, ConfigModule],
  controllers: [],
  providers: [UserClient],
  exports: [UserClient],
})
export class AuthApiModule {}
