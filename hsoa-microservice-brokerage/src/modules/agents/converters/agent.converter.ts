import { User } from '@hsoa/hsoa-api-auth';
import { convertCompanyEntityToModel } from '../../companies/converters/company.converter';
import { convertOfficeEntitiesToModels } from '../../offices/converters/office.converter';
import { AgentEntity } from '../entities/agent.entity';
import { Agent } from '@hsoa/hsoa-api-brokerage';
import { convertAgentLicenseEntityToModel } from './agent-license.converter';

export function convertAgentEntityToModel(
  input: AgentEntity,
  user: User,
): Agent {
  return {
    id: input.id,
    userId: input.userId,
    license: input.license
      ? convertAgentLicenseEntityToModel(input.license)
      : null,
    company: input.company ? convertCompanyEntityToModel(input.company) : null,
    offices: input.offices ? convertOfficeEntitiesToModels(input.offices) : [],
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
