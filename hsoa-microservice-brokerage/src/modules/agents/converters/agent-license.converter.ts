import { AgentLicense } from '@hsoa/hsoa-api-brokerage';
import { AgentLicenseEntity } from '../entities/agent-license.entity';

export function convertAgentLicenseEntityToModel(
  input: AgentLicenseEntity,
): AgentLicense {
  return {
    licenseNumber: input.licenseNumber,
    licenseState: input.licenseState,
    licenseName: input.licenseName,
    licenseDescription: input.licenseDescription,
  };
}
