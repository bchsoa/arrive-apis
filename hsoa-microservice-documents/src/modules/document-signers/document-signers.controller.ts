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
  CreateDocumentSignerRequest,
  CreateDocumentSignerResponse,
  GetDocumentSignersResponse,
  GetDocumentSignerResponse,
  UpdateDocumentSignerRequest,
  DocumentSignerOperations,
} from '@hsoa/hsoa-api-documents';
import { LocationHeaderInterceptor } from '@hsoa/hsoa-library-commons';
import { DocumentSignersService } from './document-signers.service';

@ApiTags('Document Signers')
@Controller('/api/v1/documents/signers')
export class DocumentSignersController implements DocumentSignerOperations {
  constructor(
    private readonly documentSignersService: DocumentSignersService,
  ) {}

  @Post()
  @HttpCode(201)
  @UseInterceptors(new LocationHeaderInterceptor('/api/v1/documents/signers'))
  @ApiOperation({ summary: 'Create new document signer' })
  @ApiBody({ type: CreateDocumentSignerRequest })
  @ApiResponse({
    status: 201,
    description: 'Document signer created',
    type: CreateDocumentSignerResponse,
  })
  async create(
    @Body() request: CreateDocumentSignerRequest,
  ): Promise<CreateDocumentSignerResponse> {
    return this.documentSignersService.create(request);
  }

  @Get()
  @ApiOperation({ summary: 'Get all document signers' })
  @ApiResponse({
    status: 200,
    description: 'List of document signers',
    type: GetDocumentSignersResponse,
  })
  async findAll(): Promise<GetDocumentSignersResponse> {
    return this.documentSignersService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get document signer by ID' })
  @ApiParam({ name: 'id', description: 'Document signer ID' })
  @ApiResponse({
    status: 200,
    description: 'Document signer details',
    type: GetDocumentSignerResponse,
  })
  @ApiResponse({ status: 404, description: 'Document signer not found' })
  async findOne(@Param('id') id: string): Promise<GetDocumentSignerResponse> {
    return this.documentSignersService.findOne(id);
  }

  @Patch(':id')
  @HttpCode(204)
  async update(
    @Param('id') id: string,
    @Body() request: UpdateDocumentSignerRequest,
  ): Promise<void> {
    await this.documentSignersService.update(id, request);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete document signer' })
  @ApiParam({ name: 'id', description: 'Document signer ID' })
  @ApiResponse({ status: 204, description: 'Document signer deleted' })
  @ApiResponse({ status: 404, description: 'Document signer not found' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.documentSignersService.remove(id);
  }
}
