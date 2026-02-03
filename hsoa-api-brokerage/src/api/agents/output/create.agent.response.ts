import { ApiProperty } from '@nestjs/swagger';
import { AgentCommunicationPreference } from '../agent-communication-preference.enum';

export class CreateAgentResponse {
  @ApiProperty({ description: 'Agent ID' })
  id: string;

  // The following properties should not be here.
  // Our design is that we only return an ID, but
  // we currently have client code expecting this data
  // so until we can fix that, this needs to be here

  @ApiProperty({ description: 'User ID from auth service' })
  userId: string;

  @ApiProperty({ description: 'Company ID' })
  companyId: string;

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

  @ApiProperty({ description: 'office ID', required: false })
  officeId?: string;
}
