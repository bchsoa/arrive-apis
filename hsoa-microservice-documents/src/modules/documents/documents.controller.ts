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
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import {
  CreateDocumentRequest,
  CreateDocumentResponse,
  GetDocumentsResponse,
  GetDocumentResponse,
  UpdateDocumentRequest,
  DocumentOperations,
} from '@hsoa/hsoa-api-documents';
import { LocationHeaderInterceptor } from '@hsoa/hsoa-library-commons';
import { DocumentsService } from './documents.service';

@ApiTags('Documents')
@Controller('/api/v1/documents')
export class DocumentsController implements DocumentOperations {
  constructor(private readonly documentsService: DocumentsService) {}

  @Post()
  @HttpCode(201)
  @UseInterceptors(new LocationHeaderInterceptor('/api/v1/documents'))
  @ApiOperation({ summary: 'Create new document' })
  @ApiResponse({
    status: 201,
    description: 'Document created',
  })
  async create(
    @Body() request: CreateDocumentRequest,
  ): Promise<CreateDocumentResponse> {
    return await this.documentsService.create(request);
  }

  @Get()
  @ApiOperation({ summary: 'Get all documents' })
  @ApiResponse({
    status: 200,
    description: 'List of documents',
  })
  async findAll(): Promise<GetDocumentsResponse> {
    return await this.documentsService.findAll();
  }

  @Get()
  @ApiOperation({ summary: 'Get documents by IDs' })
  @ApiResponse({
    status: 200,
    description: 'List of documents',
  })
  async findByIds(@Query('ids') ids: string[]): Promise<GetDocumentsResponse> {
    return await this.documentsService.findByIds(ids);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get document by ID' })
  @ApiParam({ name: 'id', description: 'Document ID' })
  @ApiResponse({
    status: 200,
    description: 'Document details',
  })
  @ApiResponse({ status: 404, description: 'Document not found' })
  async findOne(@Param('id') id: string): Promise<GetDocumentResponse> {
    console.log('document got called');
    return await this.documentsService.findOne(id);
  }

  @Patch(':id')
  @HttpCode(204)
  async update(
    @Param('id') id: string,
    @Body() request: UpdateDocumentRequest,
  ): Promise<void> {
    return this.documentsService.update(id, request);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete document' })
  @ApiParam({ name: 'id', description: 'Document ID' })
  @ApiResponse({ status: 204, description: 'Document deleted' })
  @ApiResponse({ status: 404, description: 'Document not found' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.documentsService.remove(id);
  }
}
