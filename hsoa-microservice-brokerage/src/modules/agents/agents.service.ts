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
    const existing = await this.agentRepository.findOne({
      where: { userId: request.userId },
      relations: ['company'],
    });

    if (existing) {
      const company = await this.companyRepository.findOne({
        where: { id: request.companyId },
      });

      if (!company) {
        throw new NotFoundException(
          `Company with ID ${request.companyId} not found`,
        );
      }

      existing.company = company;
      existing.commissionPercentage = request.commissionPercentage;

      await this.agentRepository.save(existing);

      let license = await this.agentLicenseRepository.findOne({
        where: { agent: { id: existing.id } },
      });

      if (license) {
        license.licenseNumber = request.licenseNumber;
        license.licenseState = request.licenseState;
      } else {
        license = new AgentLicenseEntity();
        license.createdBy = 'system';
        license.agent = existing;
        license.licenseNumber = request.licenseNumber;
        license.licenseState = request.licenseState;
      }

      await this.agentLicenseRepository.save(license);

      const response = new CreateAgentResponse();
      response.id = existing.id;
      response.userId = existing.userId;
      response.companyId = company.id;
      response.commissionPercentage = existing.commissionPercentage;

      return response;
    }

    const company = await this.companyRepository.findOne({
      where: { id: request.companyId },
    });

    if (!company) {
      throw new NotFoundException(
        `Company with ID ${request.companyId} not found`,
      );
    }

    const agent = new AgentEntity();
    agent.createdBy = 'system';
    agent.userId = request.userId;
    agent.company = company;
    agent.commissionPercentage = request.commissionPercentage;

    await this.agentRepository.save(agent);

    const license = new AgentLicenseEntity();
    license.createdBy = 'system';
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
