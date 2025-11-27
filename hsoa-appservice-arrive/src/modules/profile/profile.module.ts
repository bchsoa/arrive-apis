import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ProfileController } from './profile.controller';
import { ProfileService } from './profile.service';
import { AuthApiModule } from '@hsoa/hsoa-api-auth';
import { BrokerageApiModule } from '@hsoa/hsoa-api-brokerage';

@Module({
  imports: [HttpModule, AuthApiModule, BrokerageApiModule],
  controllers: [ProfileController],
  providers: [ProfileService],
})
export class ProfileModule {}
