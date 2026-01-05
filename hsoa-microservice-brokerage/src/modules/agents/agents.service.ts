import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CreateAgentRequest,
  CreateAgentResponse,
  GetAgentResponse,
} from '@hsoa/hsoa-api-brokerage';
import { AgentEntity } from './entities/agent.entity';
import { AgentLicenseEntity } from './entities/agent-license.entity';

@Injectable()
export class AgentsService {
  constructor(
    @InjectRepository(AgentEntity)
    private agentRepository: Repository<AgentEntity>,
    @InjectRepository(AgentLicenseEntity)
    private agentLicenseRepository: Repository<AgentLicenseEntity>,
  ) {}

  async create(request: CreateAgentRequest): Promise<CreateAgentResponse> {
    const existing = await this.agentRepository.findOne({
      where: { userId: request.userId },
      relations: ['company'],
    });

    if (existing) {
      existing.commissionPercentage = request.commissionPercentage;

      await this.agentRepository.save(existing);

      let license = await this.agentLicenseRepository.findOne({
        where: { agent: { id: existing.id } },
      });

      if (license) {
        license.licenseNumber = request.licenseNumber ?? '';
        license.licenseState = request.licenseState ?? '';
      } else {
        license = new AgentLicenseEntity();
        license.createdBy = 'system';
        license.agent = existing;
        license.licenseNumber = request.licenseNumber ?? '';
        license.licenseState = request.licenseState ?? '';
      }

      await this.agentLicenseRepository.save(license);

      const response = new CreateAgentResponse();
      response.id = existing.id;
      response.userId = existing.userId;
      response.commissionPercentage = existing.commissionPercentage ?? 0;

      return response;
    }

    const agent = new AgentEntity();
    agent.createdBy = request.createdBy;
    agent.userId = request.userId;
    agent.commissionPercentage = request.commissionPercentage;

    await this.agentRepository.save(agent);

    const license = new AgentLicenseEntity();
    license.createdBy = 'system';
    license.agent = agent;
    license.licenseNumber = request.licenseNumber ?? '';
    license.licenseState = request.licenseState ?? '';

    await this.agentLicenseRepository.save(license);

    const response = new CreateAgentResponse();
    response.id = agent.id;
    response.userId = agent.userId;
    // response.companyId = company.id;
    response.commissionPercentage = agent.commissionPercentage ?? 0;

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
