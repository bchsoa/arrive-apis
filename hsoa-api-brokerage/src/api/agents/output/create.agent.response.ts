import { ApiProperty } from '@nestjs/swagger';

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

  @ApiProperty({ description: 'Commission percentage' })
  commissionPercentage: number;

  @ApiProperty({ description: 'License number' })
  licenseNumber: string;

  @ApiProperty({ description: 'License state' })
  licenseState: string;
}
