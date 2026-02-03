import { ApiProperty } from '@nestjs/swagger';
import { Office } from '../office.model';

export class GetOfficeResponse {
  @ApiProperty({ type: Office })
  office: Office;
}
