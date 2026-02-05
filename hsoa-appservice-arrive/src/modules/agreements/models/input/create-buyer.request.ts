import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsOptional, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { CreateCoBuyerRequest } from './create-cobuyer.request';
import { BuyerRequest } from './buyer-request.base';

export class CreateBuyerRequest extends BuyerRequest {
  @ApiProperty({
    description: 'Co-buyers',
    type: [CreateCoBuyerRequest],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateCoBuyerRequest)
  coBuyers?: CreateCoBuyerRequest[];
}
