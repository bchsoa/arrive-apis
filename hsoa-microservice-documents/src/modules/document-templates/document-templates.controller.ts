import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Delete,
  HttpCode,
  UseInterceptors,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import {
  CreateDocumentTemplateRequest,
  CreateDocumentTemplateResponse,
  GetDocumentTemplatesResponse,
  GetDocumentTemplateResponse,
  DocumentTemplateOperations,
} from '@hsoa/hsoa-api-documents';
import { LocationHeaderInterceptor } from '@hsoa/hsoa-library-commons';
import { DocumentTemplatesService } from './document-templates.service';

@ApiTags('Document Templates')
@Controller('/api/v1/documents/templates')
export class DocumentTemplatesController implements DocumentTemplateOperations {
  constructor(
    private readonly documentTemplatesService: DocumentTemplatesService,
  ) {}

  @Post()
  @HttpCode(201)
  @UseInterceptors(new LocationHeaderInterceptor('/api/v1/documents/templates'))
  @ApiOperation({ summary: 'Create new document template' })
  @ApiResponse({
    status: 201,
    description: 'Document template created',
  })
  async create(
    @Body() request: CreateDocumentTemplateRequest,
  ): Promise<CreateDocumentTemplateResponse> {
    return await this.documentTemplatesService.create({ ...request });
  }

  @Get()
  @ApiOperation({ summary: 'Get all document templates' })
  @ApiResponse({
    status: 200,
    description: 'List of document templates',
  })
  async findAll(): Promise<GetDocumentTemplatesResponse> {
    return await this.documentTemplatesService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get document template by ID' })
  @ApiParam({ name: 'id', description: 'Document template ID' })
  @ApiResponse({
    status: 200,
    description: 'Document template details',
  })
  @ApiResponse({ status: 404, description: 'Document template not found' })
  async findOne(@Param('id') id: string): Promise<GetDocumentTemplateResponse> {
    return await this.documentTemplatesService.findOne(id);
  }

  @Get('by-type/:documentTypeCode')
  @ApiOperation({
    summary: 'Get enabled esign template by document type code',
  })
  @ApiParam({
    name: 'documentTypeCode',
    description: 'Document type code (e.g., BAA)',
  })
  @ApiResponse({
    status: 200,
    description: 'Document template details',
    type: GetDocumentTemplateResponse,
  })
  @ApiResponse({ status: 404, description: 'Document template not found' })
  async findByDocumentTypeCode(
    @Param('documentTypeCode') documentTypeCode: string,
  ): Promise<GetDocumentTemplateResponse> {
    return this.documentTemplatesService.findByDocumentTypeCode(
      documentTypeCode,
    );
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete document template' })
  @ApiParam({ name: 'id', description: 'Document template ID' })
  @ApiResponse({ status: 204, description: 'Document template deleted' })
  @ApiResponse({ status: 404, description: 'Document template not found' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.documentTemplatesService.remove(id);
  }
}
