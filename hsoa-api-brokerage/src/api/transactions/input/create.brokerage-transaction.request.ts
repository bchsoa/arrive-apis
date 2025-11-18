import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsDate,
  IsEnum,
  IsNotEmpty,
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

export class CreateBrokerageTransactionRequest {
  @ApiProperty({
    description: 'Buyer Agent ID',
    example: 'a750bfc8-c98f-406f-9fe6-3dbc2985de4a',
  })
  @IsNotEmpty()
  @IsString()
  @IsUUID()
  buyerAgentId: string;

  @ApiProperty({
    description: 'Seller Agent ID',
    example: 'a750bfc8-c98f-406f-9fe6-3dbc2985de4a',
  })
  @IsNotEmpty()
  @IsString()
  @IsUUID()
  sellerAgentId: string;

  @ApiProperty({
    description: 'Transaction Title',
    example: 'Brokerage Transaction for Buyer Agent ID and Seller Agent ID',
  })
  @IsNotEmpty()
  @IsString()
  title: string;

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
  @IsNotEmpty()
  @IsString()
  streetDirectionPrefix: string;

  @ApiProperty({
    description: 'Street name',
    example: 'Main',
  })
  @IsNotEmpty()
  @IsString()
  streetName: string;

  @ApiProperty({
    description: 'Street suffix',
    example: 'St',
  })
  @IsNotEmpty()
  @IsString()
  streetSuffix: string;

  @ApiProperty({
    description: 'Unit number',
    example: 'Apt 101',
  })
  @IsNotEmpty()
  @IsString()
  unitNumber: string;

  @ApiProperty({
    description: 'City',
    example: 'Wichita',
  })
  @IsNotEmpty()
  @IsString()
  city: string;

  @ApiProperty({
    description: 'Buyer state',
    example: 'Kansas',
  })
  @IsNotEmpty()
  state: string;

  @ApiProperty({
    description: 'Buyer postal code',
    example: '67205',
  })
  @IsNotEmpty()
  postalCode: string;

  @ApiProperty({
    description: 'Transaction Review Date',
    example: '2025-01-01',
  })
  @IsNotEmpty()
  @IsDate()
  @Type(() => Date)
  reviewDate: Date;

  @ApiProperty({
    description: 'Transaction is under contract or not',
    nullable: true,
    example: 'true',
  })
  @IsBoolean()
  @IsOptional()
  isUnderContract?: boolean = false;

  @ApiProperty({
    description: 'Transaction contract date',
    example: '2025-01-01',
  })
  @IsNotEmpty()
  @IsDate()
  @Type(() => Date)
  contractDate: Date;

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
  @IsNotEmpty()
  @IsEnum(PropertyType)
  propertyType: PropertyType;

  @ApiProperty({
    description: 'Transaction source system',
    enum: SourceSystem,
    example: SourceSystem.ARRIVE,
  })
  @IsNotEmpty()
  @IsEnum(SourceSystem)
  sourceSystem: SourceSystem = SourceSystem.ARRIVE;

  @ApiProperty({
    description: 'Transaction Type',
    enum: TransactionType,
    nullable: true,
    example: TransactionType.SALE,
  })
  @IsEnum(TransactionType)
  @IsOptional()
  transactionType?: TransactionType = TransactionType.SALE;

  @ApiProperty({
    description: 'Transaction Status',
    enum: TransactionStatus,
    nullable: true,
    example: TransactionStatus.PENDING,
  })
  @IsEnum(TransactionStatus)
  @IsOptional()
  status?: TransactionStatus = TransactionStatus.PENDING;

  @ApiProperty({
    description: 'Transaction active status',
    example: 'true',
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean = true;
}
