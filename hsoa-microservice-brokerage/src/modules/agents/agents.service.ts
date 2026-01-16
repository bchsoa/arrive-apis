import { Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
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
    private readonly agentRepository: Repository<AgentEntity>,
    @InjectRepository(AgentLicenseEntity)
    private readonly agentLicenseRepository: Repository<AgentLicenseEntity>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async create(request: CreateAgentRequest): Promise<CreateAgentResponse> {
    const existing = await this.agentRepository.findOne({
      where: { userId: request.userId },
      relations: ['company'],
    });

    if (existing) {
      // Use database transaction when updating agent and license
      return await this.dataSource.transaction(async (entityManager) => {
        existing.commissionPercentage = request.commissionPercentage;

        await entityManager.save(existing);

        let license = await entityManager.findOne(AgentLicenseEntity, {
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

        await entityManager.save(license);

        const response = new CreateAgentResponse();
        response.id = existing.id;
        response.userId = existing.userId;
        response.commissionPercentage = existing.commissionPercentage ?? 0;

        return response;
      });
    }

    // Use database transaction when creating new agent and license
    return await this.dataSource.transaction(async (entityManager) => {
      const agent = new AgentEntity();
      agent.createdBy = request.createdBy;
      agent.userId = request.userId;
      agent.commissionPercentage = request.commissionPercentage;

      await entityManager.save(agent);

      const license = new AgentLicenseEntity();
      license.createdBy = 'system';
      license.agent = agent;
      license.licenseNumber = request.licenseNumber ?? '';
      license.licenseState = request.licenseState ?? '';

      await entityManager.save(license);

      const response = new CreateAgentResponse();
      response.id = agent.id;
      response.userId = agent.userId;
      // response.companyId = company.id;
      response.commissionPercentage = agent.commissionPercentage ?? 0;

      return response;
    });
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
