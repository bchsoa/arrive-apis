import { Injectable } from '@nestjs/common';
import { GetUserResponse, UserClient } from '@hsoa/hsoa-api-auth';
import { Agent } from '@hsoa/hsoa-api-brokerage';
import { withMicroserviceErrorHandling } from '@hsoa/hsoa-library-commons';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import { CompanyConverter } from '../../companies/converters/company.converter';
import { OfficeConverter } from '../../offices/converters/office.converter';
import { AgentEntity } from '../entities/agent.entity';
import { AgentLicenseConverter } from './agent-license.converter';

@Injectable()
export class AgentConverter {
  constructor(
    private readonly userClient: UserClient,
    private readonly logger: LoggerService,
    private readonly agentLicenseConverter: AgentLicenseConverter,
    private readonly companyConverter: CompanyConverter,
    private readonly officeConverter: OfficeConverter,
  ) {}

  async convertToModel(input: AgentEntity): Promise<Agent> {
    const getUserResponse =
      await withMicroserviceErrorHandling<GetUserResponse>(
        () => this.userClient.findOne(input.userId),
        `User with ID ${input.userId} not found while converting agent`,
        this.logger,
        AgentConverter.name,
      );

    const user = getUserResponse.user;

    return {
      id: input.id,
      userId: input.userId,
      license: input.license
        ? this.agentLicenseConverter.convertToModel(input.license)
        : null,
      company: input.company
        ? this.companyConverter.convertToModel(input.company)
        : null,
      offices: input.offices
        ? this.officeConverter.convertManyToModels(input.offices)
        : [],
      firstName: user.firstName ?? '',
      lastName: user.lastName ?? '',
      email: user.email,
      phone: user.phone ?? '',
      notes: '',
      commissionPercentage: input.preferences?.commissionPercentage,
      communicationPreference: input.preferences?.communicationPreference,
      flatFeeCommission: input.preferences?.flatFeeCommission,
    };
  }

  async convertManyToModels(input: AgentEntity[]): Promise<Agent[]> {
    return Promise.all(input.map((e) => this.convertToModel(e)));
  }
}
