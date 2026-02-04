import { GetUserResponse, UserClient } from '@hsoa/hsoa-api-auth';
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import {
  CreateAgentRequest,
  CreateAgentResponse,
  GetAgentResponse,
} from '@hsoa/hsoa-api-brokerage';
import { convertAgentEntityToModel } from './converters/agent.converter';
import { AgentEntity } from './entities/agent.entity';
import { AgentLicenseEntity } from './entities/agent-license.entity';
import { AgentPreferencesEntity } from './entities/agent-preferences.entity';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import { withMicroserviceErrorHandling } from '@hsoa/hsoa-library-commons';

@Injectable()
export class AgentsService {
  constructor(
    @InjectRepository(AgentEntity)
    private readonly agentRepository: Repository<AgentEntity>,
    @InjectRepository(AgentLicenseEntity)
    private readonly agentLicenseRepository: Repository<AgentLicenseEntity>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly logger: LoggerService,
    private readonly userClient: UserClient,
  ) {}

  async create(request: CreateAgentRequest): Promise<CreateAgentResponse> {
    const existing = await this.agentRepository.findOne({
      where: { userId: request.userId },
      relations: [
        'company',
        'company.companyLicenses',
        'preferences',
        'offices',
        'license',
      ],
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

        await this.upsertPreferences(entityManager, existing, request);

        return {
          id: existing.id,
        };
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

      await this.upsertPreferences(entityManager, agent, request);

      return {
        id: agent.id,
      };
    });
  }

  async findByUserId(userId: string): Promise<GetAgentResponse> {
    const agent = await this.agentRepository.findOne({
      where: { userId },
      relations: [
        'company',
        'company.companyLicenses',
        'preferences',
        'offices',
        'license',
      ],
    });

    if (!agent) {
      this.logger.error(
        `[findByUserId] - Agent with user ID ${userId} not found.`,
        AgentsService.name,
      );
      throw new NotFoundException(`Agent with user ID ${userId} not found`);
    }

    const getUserResponse =
      await withMicroserviceErrorHandling<GetUserResponse>(
        () => this.userClient.findOne(agent.userId),
        `[findByUserId] - User with ID ${agent.userId} not found while trying to fetch the agent`,
        this.logger,
        AgentsService.name,
      );

    return {
      agent: convertAgentEntityToModel(agent, getUserResponse.user),
    };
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
