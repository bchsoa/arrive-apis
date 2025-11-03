import { ApiProperty } from '@nestjs/swagger';
import {
  IsDate,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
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

  @ApiProperty({
    description: 'Contract Start Date',
    example: '2025-01-01',
  })
  @IsNotEmpty()
  @IsDate()
  @Type(() => Date)
  startDate: Date;

  @ApiProperty({
    description: 'Contract End Date',
    example: '2026-01-01',
  })
  @IsNotEmpty()
  @IsDate()
  @Type(() => Date)
  endDate: Date;

  @ApiProperty({
    description: 'Contract State',
    example: 'Kansas',
  })
  @IsNotEmpty()
  @IsString()
  state: string;

  @ApiProperty({
    description:
      'Contract commission %. Represent as a whole number. Conversion will be taken care of.',
    example: 20,
  })
  @IsNotEmpty()
  @IsNumber()
  @Type(() => Number)
  commission: number;

  @ApiProperty({
    description: 'Contact Additional terms',
    example: 'Must close by noon on Friday',
    required: false,
  })
  @IsOptional()
  additionalTerms?: string;
}
