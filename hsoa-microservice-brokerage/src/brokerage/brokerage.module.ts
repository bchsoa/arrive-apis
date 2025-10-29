import { Module } from '@nestjs/common';
import { CompanyModule } from '../companies/company.module';

@Module({
  imports: [CompanyModule],
})
export class BrokerageModule {}
