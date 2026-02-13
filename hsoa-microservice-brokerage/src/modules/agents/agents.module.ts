import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { AgentsService } from './agents.service';
import { AgentsController } from './agents.controller';
import { AgentConverter } from './converters/agent.converter';
import { AgentLicenseConverter } from './converters/agent-license.converter';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AgentEntity } from './entities/agent.entity';
import { AgentLicenseEntity } from './entities/agent-license.entity';
import { AgentPreferencesEntity } from './entities/agent-preferences.entity';
import { CompanyEntity } from '../companies/entities/company.entity';
import { BrokerageApiModule } from '@hsoa/hsoa-api-brokerage';
import { AuthApiModule } from '@hsoa/hsoa-api-auth';
import { CompaniesModule } from '../companies/companies-module';
import { OfficesModule } from '../offices/offices-module';

@Module({
  imports: [
    HttpModule,
    TypeOrmModule.forFeature([
      AgentEntity,
      AgentLicenseEntity,
      AgentPreferencesEntity,
      CompanyEntity,
    ]),
    BrokerageApiModule,
    AuthApiModule,
    CompaniesModule,
    OfficesModule,
  ],
  controllers: [AgentsController],
  providers: [AgentsService, AgentConverter, AgentLicenseConverter],
  exports: [AgentConverter],
})
export class AgentsModule {}
