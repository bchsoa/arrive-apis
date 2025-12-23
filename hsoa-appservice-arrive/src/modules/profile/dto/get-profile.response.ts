import { ApiProperty } from '@nestjs/swagger';
import { IsOptional } from 'class-validator';

export class GetProfileResponse {
  @ApiProperty({ description: 'User ID' })
  userId: string;

  @ApiProperty({ description: 'First name' })
  firstName: string;

  @ApiProperty({ description: 'Last name' })
  lastName: string;

  @ApiProperty({ description: 'Email address' })
  email: string;

  @ApiProperty({ description: 'Phone number' })
  phone: string;

  @ApiProperty({ description: 'Address line 1', required: false })
  @IsOptional()
  address1?: string;

  @ApiProperty({ description: 'Address line 2', required: false })
  @IsOptional()
  address2?: string;

  @ApiProperty({ description: 'City', required: false })
  @IsOptional()
  city?: string;

  @ApiProperty({ description: 'State', required: false })
  @IsOptional()
  state?: string;

  @ApiProperty({ description: 'Postal code', required: false })
  @IsOptional()
  postalCode?: string;

  @ApiProperty({ description: 'Agent ID', required: false })
  @IsOptional()
  agentId?: string;

  @ApiProperty({ description: 'Company ID', required: false })
  @IsOptional()
  companyId?: string;

  @ApiProperty({ description: 'License number', required: false })
  @IsOptional()
  licenseNumber?: string;

  @ApiProperty({ description: 'License state', required: false })
  @IsOptional()
  licenseState?: string;

  @ApiProperty({ description: 'Commission percentage', required: false })
  @IsOptional()
  commissionPercentage?: number;

  @ApiProperty({ description: 'Profile completed', default: false })
  profileCompleted: boolean;
}
