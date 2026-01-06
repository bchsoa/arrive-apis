import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsDate,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { Type } from 'class-transformer';
import { SourceSystem } from '../source-system.enum';
import { PropertyType } from '../property-type.enum';
import { FinancingType } from '../financing-type.enum';
import { TransactionType } from '../transaction-type.enum';
import { TransactionStatus } from '../transaction-status.enum';

export class UpdateBrokerageTransactionRequest {
  @ApiProperty({
    description: 'Buyer Agent ID',
    example: 'a750bfc8-c98f-406f-9fe6-3dbc2985de4a',
  })
  @IsOptional()
  @IsString()
  @IsUUID()
  buyerAgentId?: string;

  @ApiProperty({
    description: 'Seller Agent ID',
    example: 'a750bfc8-c98f-406f-9fe6-3dbc2985de4a',
  })
  @IsOptional()
  @IsString()
  @IsUUID()
  sellerAgentId?: string;

  @ApiProperty({
    description: 'Transaction Title',
    example: 'Brokerage Transaction for Buyer Agent ID and Seller Agent ID',
  })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiProperty({
    description:
      'Transaction Photo - this is just a path to the S3 (or whatever storage) bucket',
    nullable: true,
    example: '/some/path/to/s3/bucket',
  })
  @IsString()
  @IsOptional()
  photo?: string;

  @ApiProperty({
    description: 'Transaction Financing Type',
    enum: FinancingType,
    nullable: true,
    example: FinancingType.CONVENTIONAL,
  })
  @IsEnum(FinancingType)
  @IsOptional()
  financingType?: FinancingType;

  @ApiProperty({
    description: 'Street direction prefix',
    example: 'N',
  })
  @IsOptional()
  @IsString()
  streetDirectionPrefix?: string;

  @ApiProperty({
    description: 'Street name',
    example: 'Main',
  })
  @IsOptional()
  @IsString()
  streetName?: string;

  @ApiProperty({
    description: 'Street suffix',
    example: 'St',
  })
  @IsOptional()
  @IsString()
  streetSuffix?: string;

  @ApiProperty({
    description: 'Unit number',
    example: 'Apt 101',
  })
  @IsOptional()
  @IsString()
  unitNumber?: string;

  @ApiProperty({
    description: 'City',
    example: 'Wichita',
  })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiProperty({
    description: 'Buyer state',
    example: 'Kansas',
  })
  @IsOptional()
  state?: string;

  @ApiProperty({
    description: 'Buyer postal code',
    example: '67205',
  })
  @IsOptional()
  postalCode?: string;

  @ApiProperty({
    description: 'Transaction Review Date',
    example: '2025-01-01',
  })
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  reviewDate?: Date;

  @ApiProperty({
    description: 'Transaction is under contract or not',
    nullable: true,
    example: 'true',
  })
  @IsBoolean()
  @IsOptional()
  isUnderContract?: boolean;

  @ApiProperty({
    description: 'Transaction contract date',
    example: '2025-01-01',
  })
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  contractDate?: Date;

  @ApiProperty({
    description: 'Transaction closed date',
    nullable: true,
    example: '2025-01-01',
  })
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  closedDate?: Date;

  @ApiProperty({
    description: 'Transaction closed reason',
    example: 'Buyer backed out',
  })
  @IsString()
  @IsOptional()
  closedReason?: string;

  @ApiProperty({
    description: 'Transaction property type',
    enum: PropertyType,
    example: PropertyType.RESIDENTIAL,
  })
  @IsOptional()
  @IsEnum(PropertyType)
  propertyType?: PropertyType;

  @ApiProperty({
    description: 'Transaction source system',
    enum: SourceSystem,
    example: SourceSystem.ARRIVE,
  })
  @IsOptional()
  @IsEnum(SourceSystem)
  sourceSystem?: SourceSystem;

  @ApiProperty({
    description: 'Transaction Type',
    enum: TransactionType,
    nullable: true,
    example: TransactionType.SALE,
  })
  @IsEnum(TransactionType)
  @IsOptional()
  transactionType?: TransactionType;

  @ApiProperty({
    description: 'Transaction Status',
    enum: TransactionStatus,
    nullable: true,
    example: TransactionStatus.PENDING,
  })
  @IsEnum(TransactionStatus)
  @IsOptional()
  status?: TransactionStatus;

  @ApiProperty({
    description: 'Transaction active status',
    example: 'true',
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiProperty({
    description: 'DocuSign Envelope ID',
    example: 'abc123-def456-ghi789',
  })
  @IsString()
  @IsOptional()
  envelopeId?: string;

  @ApiProperty({
    description: 'Mortgage addendum data (JSON)',
    required: false,
  })
  @IsOptional()
  mortgageAddendum?: Record<string, any>;

  @ApiProperty({
    description: 'Title addendum data (JSON)',
    required: false,
  })
  @IsOptional()
  titleAddendum?: Record<string, any>;

  @ApiProperty({
    description: 'Insurance addendum data (JSON)',
    required: false,
  })
  @IsOptional()
  insuranceAddendum?: Record<string, any>;

  @ApiProperty({
    description: 'PHM Survey data (JSON)',
    required: false,
  })
  @IsOptional()
  phmSurvey?: Record<string, any>;
}
