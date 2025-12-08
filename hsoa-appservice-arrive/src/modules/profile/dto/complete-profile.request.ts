import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsEmail,
  IsUUID,
  IsPhoneNumber,
} from 'class-validator';

export class CompleteProfileRequest {
  @ApiProperty({ description: 'User ID from Cognito (sub)' })
  @IsNotEmpty()
  userId: string;

  @ApiProperty({ description: 'First name' })
  @IsNotEmpty()
  firstName: string;

  @ApiProperty({ description: 'Last name' })
  @IsNotEmpty()
  lastName: string;

  @ApiProperty({ description: 'Email address' })
  @IsNotEmpty()
  @IsEmail()
  email: string;

  @ApiProperty({ description: 'Phone number' })
  @IsNotEmpty()
  @IsPhoneNumber()
  phone: string;

  @ApiProperty({ description: 'Personal address', required: false })
  @IsOptional()
  address?: string;

  @ApiProperty({ description: 'Brokerage company ID', required: false })
  @IsOptional()
  @IsUUID()
  companyId?: string;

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
    description: 'Commission percentage (e.g., 3.0 for 3%)',
    required: false,
  })
  @IsOptional()
  @IsNumber()
  commissionPercentage?: number;
}
