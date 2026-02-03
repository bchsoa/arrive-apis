import { ApiProperty } from '@nestjs/swagger';
import { Office } from '../office.model';

export class GetOfficesResponse {
  @ApiProperty({ type: Office })
  offices: Office[];
}
