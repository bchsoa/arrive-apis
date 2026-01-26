import { CommunicationConsent } from '../communication-consent.model';
import { ApiProperty } from '@nestjs/swagger';

export class GetCommunicationConsentResponse {
  @ApiProperty({
    description: 'Communication consent details',
    type: CommunicationConsent,
  })
  consent: CommunicationConsent;
}
