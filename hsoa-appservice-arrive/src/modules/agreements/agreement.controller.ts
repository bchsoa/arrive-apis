import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  HttpCode,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBadRequestResponse,
} from '@nestjs/swagger';
import { AgreementService } from './agreement.service';
import { CreateAgreementRequest } from './models/input/create-agreement.request';
import { CreateAgreementResponse } from './models/output/create.agreement.response';
import { GetAgreementsResponse } from './models/output/get.agreements.response';
import { GetAgreementResponse } from './models/output/get.agreement.response';
import { LocationHeaderInterceptor } from '@hsoa/hsoa-library-commons';
import { InitiateESignRequest } from './models/input/initiate-esign.request';
import { DocusignSessionResponse } from './models/output/docusign-session.response';
import {
  DocusignTemplateResponse,
  DocusignTemplateListResponse,
} from './models/output/docusign-template.response';
import { DocusignTemplateService } from './services/docusign-template.service';
<<<<<<< Updated upstream
=======
import { DocusignEnvelopePreviewResponse } from './models/output/docusign-envelope-preview.response';
>>>>>>> Stashed changes
import { SendLinkRequest } from './models/input/send-link.request';

@ApiTags('Agreements')
@Controller('/api/v1/agreements')
export class AgreementController {
  constructor(
    private readonly agreementsService: AgreementService,
    private readonly docusignTemplateService: DocusignTemplateService,
  ) {}

  @Post()
  @HttpCode(201)
  @UseInterceptors(new LocationHeaderInterceptor('/api/v1/agreements'))
  @ApiOperation({
    summary: 'Create a new agreement',
    description: 'Creates a new agreement with buyer information',
  })
  @ApiResponse({
    status: 201,
    description:
      'Agreement created successfully. Location header contains the URL of the created resource.',
  })
  @ApiBadRequestResponse({ description: 'Invalid input data' })
  async create(
    @Body() request: CreateAgreementRequest,
  ): Promise<CreateAgreementResponse> {
    return this.agreementsService.create(request);
  }

  @Post('send-link')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Send a link to the buyer',
    description: 'Sends a link to the buyer so they can sign documents',
  })
  @ApiResponse({
    status: 200,
    description: 'Link sent successfully',
  })
  @ApiBadRequestResponse({ description: 'Invalid input data' })
  sendLink(@Body() request: SendLinkRequest): void {
    // TODO send the link when the messaging service exists
    console.log(request); // remove me
  }

  @Get()
  @ApiOperation({
    summary: 'Get all agreements',
    description: 'Retrieves a list of all agreements',
  })
  @ApiResponse({
    status: 200,
    description: 'List of agreements retrieved successfully',
    type: GetAgreementsResponse,
  })
  findAll(): Promise<GetAgreementsResponse> {
    return this.agreementsService.findAll();
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get agreement by ID',
    description: 'Retrieves a specific agreement by its hashed ID',
  })
  @ApiParam({
    name: 'id',
    description: 'Hashed agreement ID (combines buyer ID and transaction ID)',
    example: 'abc123xyz',
  })
  @ApiResponse({
    status: 200,
    description: 'Agreement retrieved successfully',
    type: GetAgreementResponse,
  })
  @ApiBadRequestResponse({
    description:
      'Invalid or malformed agreement ID, or buyer/agent party not found',
  })
  findById(@Param('id') id: string) {
    return this.agreementsService.findOne(id);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete agreement',
    description: 'Removes an agreement by ID',
  })
  @ApiParam({
    name: 'id',
    description: 'Agreement ID',
    example: '123',
  })
  @ApiResponse({
    status: 200,
    description: 'Agreement deleted successfully',
    type: String,
  })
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
    type: [DocusignTemplateListResponse],
  })
  async listDocusignTemplates(): Promise<DocusignTemplateListResponse[]> {
    return this.docusignTemplateService.listTemplates();
  }

  @Get('docusign/templates/:templateId')
  @ApiOperation({ summary: 'Get details of a specific DocuSign template' })
  @ApiParam({ name: 'templateId', description: 'DocuSign Template ID' })
  @ApiResponse({
    status: 200,
    description: 'Template details',
    type: DocusignTemplateResponse,
  })
  @ApiResponse({ status: 404, description: 'Template not found' })
  async getDocusignTemplate(
    @Param('templateId') templateId: string,
  ): Promise<DocusignTemplateResponse> {
    return this.docusignTemplateService.getTemplate(templateId);
  }

  @Get('docusign/preview/:envelopeId')
  @ApiOperation({
    summary: 'Get responsive HTML preview verisons of agreement documnet',
  })
  @ApiParam({ name: 'evelopeId', description: 'DocuSign Envelope ID' })
  @ApiResponse({
    status: 200,
    description: 'HTML preview generated successfully',
    type: DocusignEnvelopePreviewResponse,
  })
  @ApiResponse({ status: 404, description: 'Agreement not found' })
  async getDocusignEvelopePreview(
    @Param('evelopeId') envelopeId: string,
  ): Promise<DocusignEnvelopePreviewResponse> {
    return this.agreementsService.getAgreementPreview(envelopeId);
  }
}
