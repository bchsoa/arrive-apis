import { Module } from '@nestjs/common';
import { AgentService } from './agent.service';
import { AgentController } from './agent.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AgentEntity } from './entities/agent.entity';
import { AgentLicenseEntity } from './entities/agent-license.entity';

@Module({
  imports: [TypeOrmModule.forFeature([AgentEntity, AgentLicenseEntity])],
  controllers: [AgentController],
  providers: [AgentService],
})
export class AgentsModule {}
