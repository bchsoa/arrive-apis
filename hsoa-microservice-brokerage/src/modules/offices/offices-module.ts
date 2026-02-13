import { Module } from '@nestjs/common';
import { OfficesService } from './offices.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OfficeEntity } from './entities/office.entity';
import { OfficesController } from './offices.controller';
import { AgentEntity } from '../agents/entities/agent.entity';
import { OfficeConverter } from './converters/office.converter';
import { CompaniesModule } from '../companies/companies-module';

@Module({
  imports: [
    TypeOrmModule.forFeature([AgentEntity, OfficeEntity]),
    CompaniesModule,
  ],
  controllers: [OfficesController],
  providers: [OfficesService, OfficeConverter],
  exports: [OfficeConverter],
})
export class OfficesModule {}
