import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { AgentsService } from './agents.service';
import { AgentsController } from './agents.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AgentEntity } from './entities/agent.entity';
import { AgentLicenseEntity } from './entities/agent-license.entity';
import { AgentPreferencesEntity } from './entities/agent-preferences.entity';
import { CompanyEntity } from '../companies/entities/company.entity';
import { BrokerageApiModule } from '@hsoa/hsoa-api-brokerage';
import { AuthApiModule } from '@hsoa/hsoa-api-auth';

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
  ],
  controllers: [AgentsController],
  providers: [AgentsService],
})
export class AgentsModule {}
