import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Delete,
  HttpCode,
  UseInterceptors,
  Res,
  UseGuards,
  Headers,
} from '@nestjs/common';
import { LoggerService } from '@hsoa/hsoa-library-logging';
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
import { UpdateAgreementRequest } from './models/input/update-agreement.request';
import { CreateAgreementResponse } from './models/output/create.agreement.response';
import { UpdateAgreementResponse } from './models/output/update.agreement.response';
import { GetAgreementsResponse } from './models/output/get.agreements.response';
import { GetAgreementResponse } from './models/output/get.agreement.response';
import { LocationHeaderInterceptor } from '@hsoa/hsoa-library-commons';
import { InitiateESignRequest } from './models/input/initiate-esign.request';
import { InitiateBuyerSigningRequest } from './models/input/initiate-buyer-signing.request';
import { DocusignSessionResponse } from './models/output/docusign-session.response';
import {
  DocusignTemplateResponse,
  DocusignTemplateListResponse,
} from './models/output/docusign-template.response';
import { DocusignTemplateService } from '../esign/services/template.service';
import { SendLinkRequest } from './models/input/send-link.request';
import { SendLinksRequest } from './models/input/send-links.request';
import { JwtAuthGuard } from '@hsoa/hsoa-library-auth';
import { SubmitMortgageQuestionnaireRequest } from './models/input/submit-mortgage-questionnaire.request';
import { SubmitMortgageQuestionnaireResponse } from './models/output/submit-mortgage-questionnaire.response';
import { UpdateBuyerConsentRequest } from './models/input/update-buyer-consent.request';

@ApiTags('Agreements')
@Controller('/api/v1/agreements')
export class AgreementController {
  constructor(
    private readonly agreementsService: AgreementService,
    private readonly docusignTemplateService: DocusignTemplateService,
    private readonly logger: LoggerService,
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

  @Put(':transactionId')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Update an existing draft agreement',
    description:
      'Updates an existing draft agreement with new buyer information and contract terms. Set isDraft=false to finalize and create DocuSign envelope.',
  })
  @ApiParam({
    name: 'transactionId',
    description: 'Transaction UUID',
    example: '5b3f4a01-2a9f-4635-9ac6-f79c62b68b93',
  })
  @ApiResponse({
    status: 200,
    description: 'Agreement updated successfully',
    type: UpdateAgreementResponse,
  })
  @ApiBadRequestResponse({ description: 'Invalid input data' })
  async update(
    @Param('transactionId') transactionId: string,
    @Body() request: UpdateAgreementRequest,
  ): Promise<UpdateAgreementResponse> {
    return this.agreementsService.update(transactionId, request);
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
    this.logger.log(
      `[SendLink Controller] Received send-link request: ${JSON.stringify(request)}`,
      AgreementController.name,
    );
    await this.agreementsService.sendLink(request.id);
    this.logger.log(
      `[SendLink Controller] Send-link completed successfully`,
      AgreementController.name,
    );
  }

  @Post(':transactionId/send-links')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Send links to all buyers',
    description:
      'Sends agreement links to all specified buyers via their preferred delivery methods (email/SMS)',
  })
  @ApiParam({
    name: 'transactionId',
    description: 'Transaction UUID',
    example: '5b3f4a01-2a9f-4635-9ac6-f79c62b68b93',
  })
  @ApiResponse({
    status: 200,
    description: 'Links sent successfully to all buyers',
  })
  @ApiBadRequestResponse({ description: 'Invalid input data' })
  async sendLinks(
    @Param('transactionId') transactionId: string,
    @Body() request: SendLinksRequest,
  ): Promise<void> {
    this.logger.log(
      `[SendLinks Controller] Received send-links request for transaction ${transactionId}: ${JSON.stringify(request)}`,
      AgreementController.name,
    );
    await this.agreementsService.sendLinks(transactionId, request.deliveries);
    this.logger.log(
      `[SendLinks Controller] Send-links completed successfully for transaction ${transactionId}`,
      AgreementController.name,
    );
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

  @Post('buyers/:buyerId/tcpa-consent')
  // No auth guard - buyer accesses via hash URL, not authenticated
  @HttpCode(200)
  @ApiOperation({
    summary: 'Update buyer TCPA consent',
    description: 'Allows a buyer to provide TCPA consent for communications',
  })
  @ApiParam({
    name: 'buyerId',
    description: 'Buyer user ID (from agreement hash)',
    example: '019b7f7e-8cbd-706a-a0c8-54aa169beba7',
  })
  @ApiResponse({
    status: 200,
    description: 'TCPA consent updated successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Buyer not found',
  })
  async updateBuyerConsent(
    @Param('buyerId') buyerId: string,
    @Body() request: UpdateBuyerConsentRequest,
  ): Promise<void> {
    return this.agreementsService.updateBuyerConsent(buyerId, request);
  }

  @Post('agents/:agentId/tcpa-consent')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(200)
  @ApiOperation({
    summary: 'Update agent TCPA consent',
    description: 'Allows an agent to provide TCPA consent for communications',
  })
  @ApiParam({
    name: 'agentId',
    description: 'Agent user ID',
    example: '548874b8-d021-707b-d0c6-5a844aba6d98',
  })
  @ApiResponse({
    status: 200,
    description: 'TCPA consent updated successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Agent not found',
  })
  async updateAgentConsent(
    @Param('agentId') agentId: string,
    @Body() request: UpdateBuyerConsentRequest,
  ): Promise<void> {
    return this.agreementsService.updateAgentConsent(agentId, request);
  }

  @Post(':hash/esign/buyer/initiate')
  // @UseGuards(JwtAuthGuard) - Buyer is unauthenticated, hash provides security
  @ApiOperation({
    summary:
      'Initiate DocuSign embedded signing for buyer using agreement hash',
  })
  @ApiParam({
    name: 'hash',
    description:
      'Base64 encoded hash containing buyerId and transactionId (from agreement link)',
  })
  @ApiResponse({
    status: 200,
    description: 'Signing session created successfully',
    type: DocusignSessionResponse,
  })
  @ApiResponse({ status: 400, description: 'Invalid or malformed hash' })
  @ApiResponse({ status: 404, description: 'Agreement not found' })
  async initiateBuyerSigning(
    @Param('hash') hash: string,
    @Body() request: InitiateBuyerSigningRequest,
    @Headers('origin') origin?: string,
  ): Promise<DocusignSessionResponse> {
    return this.agreementsService.initiateBuyerSigning(
      hash,
      request.returnUrl,
      origin,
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
    @Headers('origin') origin?: string,
  ): Promise<DocusignSessionResponse> {
    this.logger.log(
      `[DocuSign] Received origin header: ${origin}`,
      // eslint-disable-next-line prettier/prettier
      AgreementController.name
    );
    return this.agreementsService.initiateAgentSigning(
      agreementId,
      request.returnUrl,
      origin,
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

  @Post(':hash/mortgage-questionnaire')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Submit mortgage questionnaire for a transaction',
    description:
      'Buyer submits their mortgage financing questionnaire after completing DocuSign eSign. Updates transaction status to complete when both signing and questionnaire are done.',
  })
  @ApiParam({
    name: 'hash',
    description:
      'Base64 encoded hash containing buyerId and transactionId (from agreement link)',
  })
  @ApiResponse({
    status: 200,
    description: 'Mortgage questionnaire submitted successfully',
    type: SubmitMortgageQuestionnaireResponse,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid hash or already submitted',
  })
  @ApiResponse({ status: 404, description: 'Transaction not found' })
  @ApiResponse({
    status: 422,
    description:
      'Invalid questionnaire data (e.g., missing required willFinance)',
  })
  async submitMortgageQuestionnaire(
    @Param('hash') hash: string,
    @Body() request: SubmitMortgageQuestionnaireRequest,
  ): Promise<SubmitMortgageQuestionnaireResponse> {
    return this.agreementsService.submitMortgageQuestionnaire(hash, request);
  }
}
