import { Module } from '@nestjs/common';
import { AgreementService } from './agreement.service';
import { AgreementController } from './agreement.controller';
import { BrokerageApiModule } from '@hsoa/hsoa-api-brokerage';
import { AuthApiModule } from '@hsoa/hsoa-api-auth';

@Module({
  imports: [BrokerageApiModule, AuthApiModule],
  controllers: [AgreementController],
  providers: [AgreementService],
})
export class AgreementsModule {}
