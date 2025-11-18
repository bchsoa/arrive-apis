import { ApiProperty } from '@nestjs/swagger';
import { Agreement } from '../agreement.model';

export class GetAgreementsResponse {
  @ApiProperty({
    description: 'List of agreements',
    type: () => [Agreement],
    isArray: true,
  })
  agreements: Agreement[];
}
