import { ApiProperty } from '@nestjs/swagger';

export class CreateAgentResponse {
  @ApiProperty({ description: 'Agent ID' })
  id: string;

  @ApiProperty({ description: 'User ID' })
  userId: string;

  @ApiProperty({ description: 'Company ID' })
  companyId: string;

  @ApiProperty({ description: 'Commission percentage' })
  commissionPercentage: number;
}
