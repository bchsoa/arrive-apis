import { CreateAgentRequest } from './input/create.agent.request';
import { CreateAgentResponse } from './output/create.agent.response';

export abstract class AgentOperations {
  abstract create(request: CreateAgentRequest): Promise<CreateAgentResponse>;
}
