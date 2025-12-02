import { Controller, Post, Body, HttpCode, HttpStatus, UseInterceptors } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { LocationHeaderInterceptor } from '@hsoa/hsoa-library-commons';
import { AgentsService } from './agents.service';
import { CreateAgentRequest } from './dto/create-agent.request';
import { CreateAgentResponse } from './dto/create-agent.response';

@ApiTags('Agents')
@Controller('/api/v1/brokerages/agents')
export class AgentsController {
  constructor(private readonly agentsService: AgentsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(new LocationHeaderInterceptor('/api/v1/brokerages/agents'))
  @ApiOperation({ summary: 'Create a new agent with license information' })
  @ApiResponse({
    status: 201,
    description: 'Agent created successfully',
    type: CreateAgentResponse,
  })
  async create(@Body() request: CreateAgentRequest): Promise<CreateAgentResponse> {
    return this.agentsService.create(request);
  }
}
