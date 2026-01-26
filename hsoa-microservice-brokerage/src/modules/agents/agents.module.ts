import { Module } from '@nestjs/common';
import { AgentsService } from './agents.service';
import { AgentsController } from './agents.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AgentEntity } from './entities/agent.entity';
import { AgentLicenseEntity } from './entities/agent-license.entity';
import { AgentPreferencesEntity } from './entities/agent-preferences.entity';
import { CompanyEntity } from '../companies/entities/company.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AgentEntity,
      AgentLicenseEntity,
      AgentPreferencesEntity,
      CompanyEntity,
    ]),
  ],
  controllers: [AgentsController],
  providers: [AgentsService],
})
export class AgentsModule {}
