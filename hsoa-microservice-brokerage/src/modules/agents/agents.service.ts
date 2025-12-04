import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AgentEntity } from './entities/agent.entity';
import { AgentLicenseEntity } from './entities/agent-license.entity';
import { CompanyEntity } from '../companies/entities/company.entity';
import { CreateAgentRequest } from './dto/create-agent.request';
import { CreateAgentResponse } from './dto/create-agent.response';
import { GetAgentResponse } from './dto/get-agent.response';

@Injectable()
export class AgentsService {
  constructor(
    @InjectRepository(AgentEntity)
    private agentRepository: Repository<AgentEntity>,
    @InjectRepository(AgentLicenseEntity)
    private agentLicenseRepository: Repository<AgentLicenseEntity>,
    @InjectRepository(CompanyEntity)
    private companyRepository: Repository<CompanyEntity>,
  ) {}

  async create(request: CreateAgentRequest): Promise<CreateAgentResponse> {
    // Check if agent already exists for this user
    const existing = await this.agentRepository.findOne({
      where: { userId: request.userId },
    });

    if (existing) {
      throw new ConflictException(
        `Agent already exists for user ${request.userId}`,
      );
    }

    // Verify company exists
    const company = await this.companyRepository.findOne({
      where: { id: request.companyId },
    });

    if (!company) {
      throw new NotFoundException(
        `Company with ID ${request.companyId} not found`,
      );
    }

    // Create agent
    const agent = new AgentEntity();
    agent.createdBy = 'system'; // TODO: Get from auth context
    agent.userId = request.userId;
    agent.company = company;
    agent.commissionPercentage = request.commissionPercentage;

    await this.agentRepository.save(agent);

    // Create license
    const license = new AgentLicenseEntity();
    license.createdBy = 'system'; // TODO: Get from auth context
    license.agent = agent;
    license.licenseNumber = request.licenseNumber;
    license.licenseState = request.licenseState;

    await this.agentLicenseRepository.save(license);

    const response = new CreateAgentResponse();
    response.id = agent.id;
    response.userId = agent.userId;
    response.companyId = company.id;
    response.commissionPercentage = agent.commissionPercentage;

    return response;
  }

  async findByUserId(userId: string): Promise<GetAgentResponse | null> {
    const agent = await this.agentRepository.findOne({
      where: { userId },
      relations: ['company'],
    });

    if (!agent) {
      return null;
    }

    const license = await this.agentLicenseRepository.findOne({
      where: { agent: { id: agent.id } },
    });

    const response = new GetAgentResponse();
    response.id = agent.id;
    response.userId = agent.userId;
    response.companyId = agent.company!.id;
    response.commissionPercentage = agent.commissionPercentage!;
    response.licenseNumber = license?.licenseNumber || '';
    response.licenseState = license?.licenseState || '';

    return response;
  }
}
