import { ApiProperty } from '@nestjs/swagger';

export class GetAgentResponse {
  @ApiProperty({ description: 'Agent ID' })
  id: string;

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
