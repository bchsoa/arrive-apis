import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsEmail,
  IsUUID,
  IsPhoneNumber,
  IsEnum,
} from 'class-validator';
import { AgentCommunicationPreference } from '@hsoa/hsoa-api-brokerage';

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

  @ApiProperty({
    description:
      'Determines who affiliates should reach out to first regarding additional services',
    enum: AgentCommunicationPreference,
    required: false,
  })
  @IsOptional()
  @IsEnum(AgentCommunicationPreference)
  communicationPreference?: AgentCommunicationPreference;

  @ApiProperty({ description: 'Default flat fee commission', required: false })
  @IsOptional()
  @IsNumber()
  flatFeeCommission?: number;
}
