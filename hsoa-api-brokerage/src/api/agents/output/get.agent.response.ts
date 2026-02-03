import { ApiProperty } from '@nestjs/swagger';
import { AgentCommunicationPreference } from '../agent-communication-preference.enum';

export class GetAgentResponse {
  @ApiProperty({ description: 'Agent ID' })
  id: string;

  @ApiProperty({ description: 'User ID from auth service' })
  userId: string;

  @ApiProperty({ description: 'Company ID' })
  companyId?: string;

  @ApiProperty({ description: 'Commission percentage', required: false })
  commissionPercentage?: number;

  @ApiProperty({ description: 'License number' })
  licenseNumber: string;

  @ApiProperty({ description: 'License state' })
  licenseState: string;

  @ApiProperty({
    description:
      'Determines who affiliates should reach out to first regarding additional services',
    enum: AgentCommunicationPreference,
    required: false,
  })
  communicationPreference?: AgentCommunicationPreference;

  @ApiProperty({ description: 'Default flat fee commission', required: false })
  flatFeeCommission?: number;

  @ApiProperty({ description: 'Office ID', required: false })
  officeId?: string;
}
