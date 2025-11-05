import { Module } from '@nestjs/common';
import { PartiesService } from './parties.service';
import { PartyController } from './party.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PartyEntity } from './entities/party.entity';

@Module({
  imports: [TypeOrmModule.forFeature([PartyEntity])],
  controllers: [PartyController],
  providers: [PartiesService],
})
export class PartiesModule {}
