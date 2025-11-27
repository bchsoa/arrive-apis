import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsNumber, IsUUID } from 'class-validator';

export class CreateAgentRequest {
  @ApiProperty({ description: 'User ID from auth service' })
  @IsNotEmpty()
  userId: string;

  @ApiProperty({ description: 'Company ID' })
  @IsNotEmpty()
  @IsUUID()
  companyId: string;

  @ApiProperty({ description: 'Commission percentage (e.g., 3.0 for 3%)' })
  @IsNotEmpty()
  @IsNumber()
  commissionPercentage: number;

  @ApiProperty({ description: 'License number' })
  @IsNotEmpty()
  licenseNumber: string;

  @ApiProperty({ description: 'License state (2-letter code)' })
  @IsNotEmpty()
  licenseState: string;
}
