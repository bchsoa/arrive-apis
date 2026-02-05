import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsDate,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { UpdatePartyRequest } from '../../parties/input/update.party.request';
import { CommissionBasedOn } from '../commission-based-on-enum';

/**
 * Request DTO for updating a draft brokerage transaction.
 * Used when finalizing a draft agreement - updates all buyer/co-buyer info
 * and contract terms before DocuSign envelope creation.
 */
export class UpdateDraftBrokerageTransactionRequest {
  @ApiProperty({
    description: 'Array of parties (buyers and co-buyers) for this transaction',
    type: [UpdatePartyRequest],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdatePartyRequest)
  parties: UpdatePartyRequest[];

  @ApiProperty({
    description: 'Agent ID associated with this transaction',
    example: 'a750bfc8-c98f-406f-9fe6-3dbc2985de4a',
  })
  @IsNotEmpty()
  @IsString()
  @IsUUID()
  agentId: string;

  @ApiProperty({
    description: 'Commission percentage',
    example: 3.0,
  })
  @IsNotEmpty()
  @IsNumber()
  commission: number;

  @ApiProperty({
    description: 'What the commission is based on',
    enum: CommissionBasedOn,
    example: CommissionBasedOn.PURCHASE_PRICE,
  })
  @IsNotEmpty()
  @IsEnum(CommissionBasedOn)
  commissionBasedOn: CommissionBasedOn;

  @ApiProperty({
    description: 'Flat commission fee (optional)',
    example: 500.0,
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
  commissionOtherAmount?: number;

  @ApiProperty({
    description: 'State where the transaction takes place',
    example: 'Kansas',
  })
  @IsNotEmpty()
  @IsString()
  state: string;

  @ApiProperty({
    description: 'Agreement start date',
    example: '2025-01-15',
  })
  @IsNotEmpty()
  @IsDate()
  @Type(() => Date)
  startDate: Date;

  @ApiProperty({
    description: 'Agreement end date',
    example: '2026-01-15',
  })
  @IsNotEmpty()
  @IsDate()
  @Type(() => Date)
  endDate: Date;

  @ApiProperty({
    description: 'Additional data stored as JSON string',
    example: '{"notes": "Additional transaction details"}',
    required: false,
  })
  @IsOptional()
  @IsString()
  data?: string;

  @ApiProperty({
    description: 'Whether this transaction is still a draft',
    example: false,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isDraft?: boolean;

  @ApiProperty({
    description: 'Notes from the agent to the buyer',
    example: 'Please review the terms carefully.',
    required: false,
  })
  @IsOptional()
  @IsString()
  agentToBuyerNotes?: string;
}
