import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  HttpCode,
  UseInterceptors,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBadRequestResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { AgreementService } from './agreement.service';
import { CreateAgreementRequest } from './models/input/create-agreement.request';
import { CreateAgreementResponse } from './models/output/create.agreement.response';
import { GetAgreementsResponse } from './models/output/get.agreements.response';
import { GetAgreementResponse } from './models/output/get.agreement.response';
import { LocationHeaderInterceptor } from '@hsoa/hsoa-library-commons';
import { OptionalJwtAuthGuard } from '../../guards/optional-jwt-auth.guard';
import { LocationHeaderInterceptor, JwtAuthGuard } from '@hsoa/hsoa-library-commons';
import { InitiateESignRequest } from './models/input/initiate-esign.request';
import { DocusignSessionResponse } from './models/output/docusign-session.response';
import {
  DocusignTemplateResponse,
  DocusignTemplateListResponse,
} from './models/output/docusign-template.response';
import { DocusignTemplateService } from './services/docusign-template.service';
import { CreateDraftPreviewRequest } from './models/input/create-draft-preview.request';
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
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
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
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Send a link to the buyer',
    description: 'Sends a link to the buyer so they can sign documents',
  })
  @ApiResponse({
    status: 200,
    description: 'Link sent successfully',
  })
  @ApiBadRequestResponse({ description: 'Invalid input data' })
  async sendLink(@Body() request: SendLinkRequest): Promise<void> {
    const res = await this.agreementsService.sendLink(request.id);
    console.log(res);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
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
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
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
  // @UseGuards(JwtAuthGuard)
  // @ApiBearerAuth()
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

    return this.agreementsService.initiateBuyerSigning(
      agreementId,
      buyerEmail,
      request.firstName,
      request.lastName,
      request.returnUrl,
    );
  }

  @Post(':id/esign/agent/initiate')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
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
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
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
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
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

  @Post('docusign/preview-draft')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Create draft envelope and get preview info',
    description:
      'Creates a draft DocuSign envelope and returns the envelope ID for PDF preview',
  })
  @ApiResponse({
    status: 200,
    description: 'Draft created successfully',
    schema: {
      type: 'object',
      properties: {
        envelopeId: { type: 'string' },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Invalid request' })
  async createDraftPreview(
    @Body() request: CreateDraftPreviewRequest,
  ): Promise<{ envelopeId: string }> {
    return this.agreementsService.createDraftPreview(request);
  }

  @Get('docusign/preview/:envelopeId/pdf')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get PDF preview of draft envelope',
    description: 'Returns the PDF document for the given envelope ID',
  })
  @ApiParam({
    name: 'envelopeId',
    description: 'DocuSign Envelope ID',
    example: 'abc123-def456-ghi789',
  })
  @ApiResponse({
    status: 200,
    description: 'PDF document',
    content: {
      'application/pdf': {
        schema: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Envelope not found' })
  async getPreviewPdf(
    @Param('envelopeId') envelopeId: string,
    @Res() res: Response,
  ): Promise<void> {
    const pdfBuffer =
      await this.agreementsService.getEnvelopeDocument(envelopeId);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      'inline; filename="agreement-preview.pdf"',
    );
    res.send(pdfBuffer);
  }
}
