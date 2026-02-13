import { Injectable } from '@nestjs/common';
import { AgentLicense } from '@hsoa/hsoa-api-brokerage';
import { AgentLicenseEntity } from '../entities/agent-license.entity';

@Injectable()
export class AgentLicenseConverter {
  convertToModel(input: AgentLicenseEntity): AgentLicense {
    return {
      licenseNumber: input.licenseNumber,
      licenseState: input.licenseState,
      licenseName: input.licenseName,
      licenseDescription: input.licenseDescription,
    };
  }
}
