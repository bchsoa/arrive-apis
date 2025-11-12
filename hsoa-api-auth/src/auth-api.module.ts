import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { UserClient } from './http/user.client';
import { UserOperations } from './api/users/user.operations';

@Module({
  imports: [HttpModule],
  controllers: [],
  providers: [],
  exports: [UserClient, UserOperations],
})
export class AuthApiModule {}
