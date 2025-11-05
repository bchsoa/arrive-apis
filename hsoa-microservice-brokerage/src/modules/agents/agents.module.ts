import { Module } from '@nestjs/common';
import { AgentsService } from './agents.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AgentEntity } from './entities/agent.entity';
import { AgentLicenseEntity } from './entities/agent-license.entity';

@Module({
  imports: [TypeOrmModule.forFeature([AgentEntity, AgentLicenseEntity])],
  controllers: [],
  providers: [AgentsService],
})
export class AgentsModule {}
