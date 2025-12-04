import { Module } from '@nestjs/common';
import { ProfileController } from './profile.controller';
import { ProfileService } from './profile.service';
import { AuthApiModule } from '@hsoa/hsoa-api-auth';
import { BrokerageApiModule } from '@hsoa/hsoa-api-brokerage';

@Module({
  imports: [AuthApiModule, BrokerageApiModule],
  controllers: [ProfileController],
  providers: [ProfileService],
})
export class ProfileModule {}
