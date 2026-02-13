import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommunicationConsentEntity } from './entities/communication-consent.entity';
import { CommunicationConsentsService } from './communication-consents.service';
import { CommunicationConsentsController } from './communication-consents.controller';
import { CommunicationConsentConverter } from './converters/communication-consent.converter';

@Module({
  imports: [TypeOrmModule.forFeature([CommunicationConsentEntity])],
  controllers: [CommunicationConsentsController],
  providers: [CommunicationConsentsService, CommunicationConsentConverter],
  exports: [CommunicationConsentsService],
})
export class CommunicationConsentsModule {}
