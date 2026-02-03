import { Module } from '@nestjs/common';
import { OfficesService } from './offices.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OfficeEntity } from './entities/office.entity';
import { OfficesController } from './offices.controller';
import { AgentEntity } from '../agents/entities/agent.entity';

@Module({
  imports: [TypeOrmModule.forFeature([AgentEntity, OfficeEntity])],
  controllers: [OfficesController],
  providers: [OfficesService],
})
export class OfficesModule {}
