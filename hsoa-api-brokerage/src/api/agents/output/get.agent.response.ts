import { ApiProperty } from '@nestjs/swagger';
import { Agent } from '../agent.model';

export class GetAgentResponse {
  @ApiProperty({ description: 'The agent' })
  agent: Agent;
}
