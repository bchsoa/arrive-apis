import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsDate,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { UpdateBuyerRequest } from './update-buyer.request';
import { Transform, Type } from 'class-transformer';
import { CommissionBasedOn } from '@hsoa/hsoa-api-brokerage';

export class UpdateAgreementRequest {
  @ApiProperty({
    description: 'The Buyer for the agreement',
    example: '',
  })
  @IsNotEmpty()
  @ValidateNested()
  @Type(() => UpdateBuyerRequest)
  buyer: UpdateBuyerRequest;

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
    description:
      'What the commission is based on (accepts lowercase, transforms to uppercase)',
    example: 'purchase_price',
    enum: ['purchase_price', 'other', 'PURCHASE_PRICE', 'OTHER'],
  })
  @IsNotEmpty()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.toUpperCase() : value,
  )
  @IsEnum(CommissionBasedOn)
  commissionBasedOn: CommissionBasedOn;

  @ApiProperty({
    description: 'Commission fee amount in dollars',
    example: 1500.0,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  commissionFee?: number;

  @ApiProperty({
    description:
      'The amount the commission percentage is based on when commissionBasedOn is "other"',
    example: 250000.0,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  commissionOtherAmount?: number;

  @ApiProperty({
    description: 'Contact Additional terms',
    example: 'Must close by noon on Friday',
    required: false,
  })
  @IsOptional()
  additionalTerms?: string;

  @ApiProperty({
    description:
      'When true, keeps as draft without creating DocuSign envelope. When false, finalizes and creates envelope.',
    example: false,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isDraft?: boolean;

  @ApiProperty({
    description: 'Notes from the agent to appear on the buyer agreement',
    example: 'Please review section 3 carefully.',
    required: false,
  })
  @IsOptional()
  @IsString()
  agentToBuyerNotes?: string;
}
