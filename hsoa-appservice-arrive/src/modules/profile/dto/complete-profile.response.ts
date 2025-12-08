import { ApiProperty } from '@nestjs/swagger';

export class CompleteProfileResponse {
  @ApiProperty({ description: 'User ID' })
  userId: string;

  @ApiProperty({ description: 'Agent ID in brokerage system', required: false })
  agentId?: string;

  @ApiProperty({ description: 'Success message' })
  message: string;
}
