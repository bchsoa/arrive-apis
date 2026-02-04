import { ApiProperty } from '@nestjs/swagger';

export class CreateAgentResponse {
  @ApiProperty({ description: 'Agent ID' })
  id: string;
}
