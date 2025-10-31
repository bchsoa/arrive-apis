import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, ValidateNested } from 'class-validator';
import { CreateBuyerRequest } from './create-buyer.request';
import { Type } from 'class-transformer';

export class CreateAgreementRequest {
  @ApiProperty({
    description: 'The Buyer for the agreement',
    example: '',
  })
  @IsNotEmpty()
  @ValidateNested()
  @Type(() => CreateBuyerRequest)
  buyer: CreateBuyerRequest;
}
