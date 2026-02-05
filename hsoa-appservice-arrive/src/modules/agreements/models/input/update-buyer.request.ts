import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsOptional, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { UpdateCoBuyerRequest } from './update-cobuyer.request';
import { BuyerRequest } from './buyer-request.base';

export class UpdateBuyerRequest extends BuyerRequest {
  @ApiProperty({
    description: 'ID of the buyer party being updated',
    example: '01936d1d-af6d-7e70-9f4e-d4e5f6a7b8c1',
  })
  @IsString()
  partyId: string;

  @ApiProperty({
    description: 'Co-buyers',
    type: [UpdateCoBuyerRequest],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdateCoBuyerRequest)
  coBuyers?: UpdateCoBuyerRequest[];
}
