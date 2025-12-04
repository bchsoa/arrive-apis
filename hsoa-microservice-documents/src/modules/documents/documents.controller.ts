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
  @ApiBody({ type: CreateDocumentRequest })
  @ApiResponse({
    status: 201,
    description: 'Document created',
    type: CreateDocumentResponse,
  })
  async create(
    @Body() request: CreateDocumentRequest,
  ): Promise<CreateDocumentResponse> {
    const result = await this.documentsService.create({ ...request });
    return { ...result };
  }

  @Get()
  @ApiOperation({ summary: 'Get all documents' })
  @ApiResponse({
    status: 200,
    description: 'List of documents',
    type: GetDocumentsResponse,
  })
  async findAll(): Promise<GetDocumentsResponse> {
    const result = await this.documentsService.findAll();
    return { ...result };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get document by ID' })
  @ApiParam({ name: 'id', description: 'Document ID' })
  @ApiResponse({
    status: 200,
    description: 'Document details',
    type: GetDocumentResponse,
  })
  @ApiResponse({ status: 404, description: 'Document not found' })
  async findOne(@Param('id') id: string): Promise<GetDocumentResponse> {
    const result = await this.documentsService.findOne(id);
    return { ...result };
  }

  @Patch(':id')
  @HttpCode(204)
  async update(
    @Param('id') id: string,
    @Body() request: UpdateDocumentRequest,
  ): Promise<void> {
    return this.documentsService.update(id, { ...request });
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
