import { Module } from '@nestjs/common';
import { PartiesService } from './parties.service';
import { PartiesController } from './parties.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PartyEntity } from './entities/party.entity';
import { PartyConverter } from './converters/party.converter';

@Module({
  imports: [TypeOrmModule.forFeature([PartyEntity])],
  controllers: [PartiesController],
  providers: [PartiesService, PartyConverter],
  exports: [PartiesService, PartyConverter],
})
export class PartiesModule {}
