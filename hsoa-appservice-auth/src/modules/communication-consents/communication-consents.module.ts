import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommunicationConsentEntity } from './entities/communication-consent.entity';
import { CommunicationConsentsService } from './communication-consents.service';
import { CommunicationConsentsController } from './communication-consents.controller';

@Module({
  imports: [TypeOrmModule.forFeature([CommunicationConsentEntity])],
  controllers: [CommunicationConsentsController],
  providers: [CommunicationConsentsService],
  exports: [CommunicationConsentsService],
})
export class CommunicationConsentsModule {}
