import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  UseInterceptors,
  Get,
  Param,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { LocationHeaderInterceptor } from '@hsoa/hsoa-library-commons';
import { AgentsService } from './agents.service';
import { CreateAgentRequest } from './dto/create-agent.request';
import { CreateAgentResponse } from './dto/create-agent.response';
import { GetAgentResponse } from './dto/get-agent.response';

@ApiTags('Agents')
@Controller('/api/v1/brokerages/agents')
export class AgentsController {
  constructor(private readonly agentsService: AgentsService) {}

  @Get('user/:userId')
  @ApiOperation({ summary: 'Get agent by user ID' })
  @ApiResponse({
    status: 200,
    description: 'Agent found',
    type: GetAgentResponse,
  })
  @ApiResponse({
    status: 404,
    description: 'Agent not found',
  })
  async findByUserId(
    @Param('userId') userId: string,
  ): Promise<GetAgentResponse | null> {
    return this.agentsService.findByUserId(userId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(new LocationHeaderInterceptor('/api/v1/brokerages/agents'))
  @ApiOperation({ summary: 'Create a new agent with license information' })
  @ApiResponse({
    status: 201,
    description: 'Agent created successfully',
    type: CreateAgentResponse,
  })
  async create(
    @Body() request: CreateAgentRequest,
  ): Promise<CreateAgentResponse> {
    return this.agentsService.create(request);
  }
}
