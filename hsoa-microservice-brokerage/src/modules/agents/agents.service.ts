import { Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import {
  CreateAgentRequest,
  CreateAgentResponse,
  GetAgentResponse,
} from '@hsoa/hsoa-api-brokerage';
import { AgentEntity } from './entities/agent.entity';
import { AgentLicenseEntity } from './entities/agent-license.entity';
import { AgentPreferencesEntity } from './entities/agent-preferences.entity';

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
      relations: ['company', 'preferences'],
    });

    if (existing) {
      // Use database transaction when updating agent and license
      return await this.dataSource.transaction(async (entityManager) => {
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

        const preferences = await this.upsertPreferences(
          entityManager,
          existing,
          request,
        );
        const resolvedPreferences = preferences ?? existing.preferences ?? null;

        const response = new CreateAgentResponse();
        response.id = existing.id;
        response.userId = existing.userId;
        response.commissionPercentage =
          resolvedPreferences?.commissionPercentage;
        response.communicationPreference =
          resolvedPreferences?.communicationPreference;
        response.flatFeeCommission = resolvedPreferences?.flatFeeCommission;

        return response;
      });
    }

    // Use database transaction when creating new agent and license
    return await this.dataSource.transaction(async (entityManager) => {
      const agent = new AgentEntity();
      agent.createdBy = request.createdBy;
      agent.userId = request.userId;
      await entityManager.save(agent);

      const license = new AgentLicenseEntity();
      license.createdBy = 'system';
      license.agent = agent;
      license.licenseNumber = request.licenseNumber ?? '';
      license.licenseState = request.licenseState ?? '';

      await entityManager.save(license);

      const preferences = await this.upsertPreferences(
        entityManager,
        agent,
        request,
      );

      const response = new CreateAgentResponse();
      response.id = agent.id;
      response.userId = agent.userId;
      // response.companyId = company.id;
      response.commissionPercentage = preferences?.commissionPercentage;
      response.communicationPreference = preferences?.communicationPreference;
      response.flatFeeCommission = preferences?.flatFeeCommission;

      return response;
    });
  }

  async findByUserId(userId: string): Promise<GetAgentResponse | null> {
    const agent = await this.agentRepository.findOne({
      where: { userId },
      relations: ['company', 'preferences'],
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
    response.companyId = agent.company?.id;
    response.commissionPercentage = agent.preferences?.commissionPercentage;
    response.licenseNumber = license?.licenseNumber || '';
    response.licenseState = license?.licenseState || '';
    response.communicationPreference =
      agent.preferences?.communicationPreference;
    response.flatFeeCommission = agent.preferences?.flatFeeCommission;

    return response;
  }

  private async upsertPreferences(
    entityManager: EntityManager,
    agent: AgentEntity,
    request: CreateAgentRequest,
  ): Promise<AgentPreferencesEntity | null> {
    if (
      request.communicationPreference === undefined &&
      request.flatFeeCommission === undefined &&
      request.commissionPercentage === undefined
    ) {
      return null;
    }

    let preferences = await entityManager.findOne(AgentPreferencesEntity, {
      where: { agent: { id: agent.id } },
    });

    if (!preferences) {
      preferences = new AgentPreferencesEntity();
      preferences.createdBy = 'system';
      preferences.agent = agent;
    }

    if (request.communicationPreference !== undefined) {
      preferences.communicationPreference = request.communicationPreference;
    }

    if (request.commissionPercentage !== undefined) {
      preferences.commissionPercentage = request.commissionPercentage;
    }

    if (request.flatFeeCommission !== undefined) {
      preferences.flatFeeCommission = request.flatFeeCommission;
    }

    return entityManager.save(preferences);
  }
}
