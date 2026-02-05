import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';
import { BuyerRequest } from './buyer-request.base';

export class UpdateCoBuyerRequest extends BuyerRequest {
  @ApiProperty({
    description: 'ID of the co-buyer party being updated',
    example: '01936d1d-af6d-7e70-9f4e-d4e5f6a7b8c1',
  })
  @IsString()
  partyId: string;
}
