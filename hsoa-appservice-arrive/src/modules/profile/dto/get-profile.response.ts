import { ApiProperty } from '@nestjs/swagger';
import { IsOptional } from 'class-validator';
import { AgentCommunicationPreference } from '@hsoa/hsoa-api-brokerage';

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

  @ApiProperty({
    description:
      'Determines who affiliates should reach out to first regarding additional services',
    enum: AgentCommunicationPreference,
    required: false,
  })
  @IsOptional()
  communicationPreference?: AgentCommunicationPreference;

  @ApiProperty({ description: 'Default flat fee commission', required: false })
  @IsOptional()
  flatFeeCommission?: number;

  @ApiProperty({ description: 'Profile completed', default: false })
  profileCompleted: boolean;

  @ApiProperty({
    description: 'Whether or not the TCPA consent is given',
    default: false,
  })
  tcpaConsentGiven: boolean;

  @ApiProperty({
    description: 'Whether or not TCPA has been handled',
  })
  tcpaConsentExists: boolean;
}
