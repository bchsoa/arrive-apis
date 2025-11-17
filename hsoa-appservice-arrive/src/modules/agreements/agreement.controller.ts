import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { AgreementService } from './agreement.service';
import { CreateAgreementRequest } from './models/input/create-agreement.request';
import { CreateAgreementResponse } from './models/output/create-agreement.response';
import { GetAgreementsResponse } from './models/output/get-agreements.response';
import { InitiateESignRequest } from './models/input/initiate-esign.request';
import { DocusignSessionResponse } from './models/output/docusign-session.response';
import { DocusignTemplateService } from './services/docusign-template.service';

@ApiTags('agreements')
@Controller('/api/v1/agreements')
export class AgreementController {
  constructor(
    private readonly agreementsService: AgreementService,
    private readonly docusignTemplateService: DocusignTemplateService,
  ) {}

  @Post()
  create(
    @Body() request: CreateAgreementRequest,
  ): Promise<CreateAgreementResponse> {
    return this.agreementsService.create(request);
  }

  @Get()
  findAll(): GetAgreementsResponse {
    return this.agreementsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.agreementsService.findOne(+id);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.agreementsService.remove(+id);
  }

  @Post(':id/esign/buyer/initiate')
  @ApiOperation({ summary: 'Initiate DocuSign embedded signing for buyer' })
  @ApiParam({ name: 'id', description: 'Agreement ID' })
  @ApiResponse({
    status: 200,
    description: 'Signing session created successfully',
    type: DocusignSessionResponse,
  })
  @ApiResponse({ status: 404, description: 'Agreement not found' })
  async initiateBuyerSigning(
    @Param('id') agreementId: string,
    @Body() request: InitiateESignRequest,
  ): Promise<DocusignSessionResponse> {
    const buyerEmail = 'buyer@example.com';
    const buyerName = 'John Buyer';

    return this.agreementsService.initiateBuyerSigning(
      agreementId,
      buyerEmail,
      buyerName,
      request.returnUrl,
    );
  }

  @Post(':id/esign/agent/initiate')
  @ApiOperation({ summary: 'Initiate DocuSign embedded signing for agent' })
  @ApiParam({ name: 'id', description: 'Agreement ID' })
  @ApiResponse({
    status: 200,
    description: 'Signing session created successfully',
    type: DocusignSessionResponse,
  })
  @ApiResponse({ status: 404, description: 'Agreement not found' })
  async initiateAgentSigning(
    @Param('id') agreementId: string,
    @Body() request: InitiateESignRequest,
  ): Promise<DocusignSessionResponse> {
    const agentEmail = 'agent@example.com';
    const agentName = 'Jane Agent';

    return this.agreementsService.initiateAgentSigning(
      agreementId,
      agentEmail,
      agentName,
      request.returnUrl,
    );
  }

  @Get('docusign/templates')
  @ApiOperation({ summary: 'List all DocuSign templates' })
  @ApiResponse({
    status: 200,
    description: 'List of available DocuSign templates',
  })
  async listDocusignTemplates() {
    return this.docusignTemplateService.listTemplates();
  }

  @Get('docusign/templates/:templateId')
  @ApiOperation({ summary: 'Get details of a specific DocuSign template' })
  @ApiParam({ name: 'templateId', description: 'DocuSign Template ID' })
  @ApiResponse({
    status: 200,
    description: 'Template details',
  })
  @ApiResponse({ status: 404, description: 'Template not found' })
  async getDocusignTemplate(@Param('templateId') templateId: string) {
    return this.docusignTemplateService.getTemplate(templateId);
  }
}
