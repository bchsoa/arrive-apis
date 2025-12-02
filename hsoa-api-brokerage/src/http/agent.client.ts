import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { AgentOperations } from '../api/agents/agent.operations';
import { CreateAgentRequest } from '../api/agents/input/create.agent.request';
import { CreateAgentResponse } from '../api/agents/output/create.agent.response';
import { GetAgentResponse } from '../api/agents/output/get.agent.response';

@Injectable()
export class AgentClient extends AgentOperations {
  private readonly serviceUrl: string;

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {
    super();
    this.serviceUrl = this.config.getServiceUrl('brokerage');
  }

  async createOrUpdate(
    request: CreateAgentRequest,
  ): Promise<CreateAgentResponse> {
    const response = await firstValueFrom(
      this.http.post<void>(
        `${this.serviceUrl}/api/v1/brokerages/agents`,
        request,
      ),
    );

    const location = response.headers['location'] as string | undefined;
    if (!location) {
      throw new Error('Missing Location header in response');
    }

    const id = this.extractIdFromLocation(location);
    const result = new CreateAgentResponse();
    result.id = id;
    return result;
  }

  async findByUserId(userId: string): Promise<GetAgentResponse | null> {
    try {
      const response = await firstValueFrom(
        this.http.get<GetAgentResponse>(
          `${this.serviceUrl}/api/v1/brokerages/agents/user/${userId}`,
        ),
      );
      return response.data;
    } catch {
      return null;
    }
  }

  private extractIdFromLocation(location: string): string {
    const parts = location.split('/');
    const id = parts[parts.length - 1];
    if (!id) {
      throw new Error('Could not parse ID from Location header');
    }
    return id;
  }
}
