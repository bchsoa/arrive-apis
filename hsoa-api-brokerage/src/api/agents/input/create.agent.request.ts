import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsOptional, IsUUID } from 'class-validator';

export class CreateAgentRequest {
  @ApiProperty({ description: 'User ID from auth service' })
  @IsNotEmpty()
  userId: string;

  @ApiProperty({ description: 'Company ID', required: false })
  @IsOptional()
  @IsUUID()
  companyId?: string;

  @ApiProperty({
    description: 'Commission percentage (e.g., 3.0 for 3%)',
    required: false,
  })
  @IsOptional()
  @IsNumber()
  commissionPercentage?: number;

  @ApiProperty({ description: 'License number', required: false })
  @IsOptional()
  licenseNumber?: string;

  @ApiProperty({
    description: 'License state (2-letter code)',
    required: false,
  })
  @IsOptional()
  licenseState?: string;

  @ApiProperty({
    description: 'Who or what created the data',
  })
  @IsNotEmpty()
  createdBy: string;
}
