import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Delete,
  HttpCode,
  UseInterceptors,
  Patch,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
} from '@nestjs/swagger';
import {
  CreateDocumentTemplateRequest,
  CreateDocumentTemplateResponse,
  GetDocumentTemplatesResponse,
  GetDocumentTemplateResponse,
  UpdateDocumentTemplateRequest,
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
  @ApiBody({ type: CreateDocumentTemplateRequest })
  @ApiResponse({
    status: 201,
    description: 'Document template created',
    type: CreateDocumentTemplateResponse,
  })
  async create(
    @Body() request: CreateDocumentTemplateRequest,
  ): Promise<CreateDocumentTemplateResponse> {
    const result = await this.documentTemplatesService.create({ ...request });
    return { ...result };
  }

  @Get()
  @ApiOperation({ summary: 'Get all document templates' })
  @ApiResponse({
    status: 200,
    description: 'List of document templates',
    type: GetDocumentTemplatesResponse,
  })
  async findAll(): Promise<GetDocumentTemplatesResponse> {
    const result = await this.documentTemplatesService.findAll();
    return { ...result };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get document template by ID' })
  @ApiParam({ name: 'id', description: 'Document template ID' })
  @ApiResponse({
    status: 200,
    description: 'Document template details',
    type: GetDocumentTemplateResponse,
  })
  @ApiResponse({ status: 404, description: 'Document template not found' })
  async findOne(@Param('id') id: string): Promise<GetDocumentTemplateResponse> {
    const result = await this.documentTemplatesService.findOne(id);
    return { ...result };
  }

  @Patch(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Update document template' })
  @ApiParam({ name: 'id', description: 'Document template ID' })
  @ApiBody({ type: UpdateDocumentTemplateRequest })
  @ApiResponse({ status: 204, description: 'Document template updated' })
  @ApiResponse({ status: 404, description: 'Document template not found' })
  async update(
    @Param('id') id: string,
    @Body() request: UpdateDocumentTemplateRequest,
  ): Promise<void> {
    return this.documentTemplatesService.update(id, { ...request });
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
