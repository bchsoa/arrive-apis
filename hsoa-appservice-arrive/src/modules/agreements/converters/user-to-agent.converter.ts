import { Agent } from '../models/agent.model';
import { User } from '@hsoa/hsoa-api-auth';

export function convertUserToAgent(user: User, agentId: string): Agent {
  const agent = new Agent();
  agent.id = agentId;
  agent.firstName = user.firstName ?? '';
  agent.middleName = user.middleName;
  agent.lastName = user.lastName ?? '';
  agent.email = user.email;
  agent.phone = user.phone ?? '';
  agent.notes = 'Let me know if you have any questions!';
  return agent;
}
