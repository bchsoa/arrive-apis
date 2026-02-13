import { ApiProperty } from '@nestjs/swagger';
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
  address1?: string;

  @ApiProperty({ description: 'Address line 2', required: false })
  address2?: string;

  @ApiProperty({ description: 'City', required: false })
  city?: string;

  @ApiProperty({ description: 'State', required: false })
  state?: string;

  @ApiProperty({ description: 'Postal code', required: false })
  postalCode?: string;

  @ApiProperty({ description: 'Agent ID', required: false })
  agentId?: string;

  @ApiProperty({
    description: 'The name of the office the agent works for',
    required: false,
  })
  officeName?: string;

  @ApiProperty({ description: 'Company ID', required: false })
  companyId?: string;

  @ApiProperty({ description: 'License number', required: false })
  licenseNumber?: string;

  @ApiProperty({ description: 'License state', required: false })
  licenseState?: string;

  @ApiProperty({ description: 'Commission percentage', required: false })
  commissionPercentage?: number;

  @ApiProperty({
    description:
      'Determines who affiliates should reach out to first regarding additional services',
    enum: AgentCommunicationPreference,
    required: false,
  })
  communicationPreference?: AgentCommunicationPreference;

  @ApiProperty({ description: 'Default flat fee commission', required: false })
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
