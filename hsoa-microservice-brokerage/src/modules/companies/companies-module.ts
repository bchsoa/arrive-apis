import { Module } from '@nestjs/common';
import { CompaniesService } from './companies.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CompanyEntity } from './entities/company.entity';
import { CompaniesController } from './companies.controller';
import { CompanyConverter } from './converters/company.converter';
import { CompanyLicenseConverter } from './converters/company-license.converter';

@Module({
  imports: [TypeOrmModule.forFeature([CompanyEntity])],
  controllers: [CompaniesController],
  providers: [CompaniesService, CompanyConverter, CompanyLicenseConverter],
  exports: [CompanyConverter],
})
export class CompaniesModule {}
