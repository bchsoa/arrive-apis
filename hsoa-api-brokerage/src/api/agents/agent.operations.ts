import { CreateAgentRequest } from './input/create.agent.request';
import { CreateAgentResponse } from './output/create.agent.response';
import { GetAgentResponse } from './output/get.agent.response';

export abstract class AgentOperations {
  abstract createOrUpdate(
    request: CreateAgentRequest,
  ): Promise<CreateAgentResponse>;
  abstract findByUserId(userId: string): Promise<GetAgentResponse | null>;
}
