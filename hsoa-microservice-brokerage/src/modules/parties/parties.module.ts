import { Module } from '@nestjs/common';
import { PartiesService } from './parties.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PartyEntity } from './entities/party.entity';

@Module({
  imports: [TypeOrmModule.forFeature([PartyEntity])],
  controllers: [],
  providers: [PartiesService],
})
export class PartiesModule {}
