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
  CreateDocumentSignerRequest,
  CreateDocumentSignerResponse,
  GetDocumentSignersResponse,
  GetDocumentSignerResponse,
  DocumentSignerOperations,
} from '@hsoa/hsoa-api-documents';
import { LocationHeaderInterceptor } from '@hsoa/hsoa-library-commons';
import { DocumentSignersService } from './document-signers.service';

@ApiTags('Document Signers')
@Controller('/api/v1/document-signers')
export class DocumentSignersController implements DocumentSignerOperations {
  constructor(
    private readonly documentSignersService: DocumentSignersService,
  ) {}

  @Post()
  @HttpCode(201)
  @UseInterceptors(new LocationHeaderInterceptor('/api/v1/document-signers'))
  @ApiOperation({ summary: 'Create new document signer' })
  @ApiResponse({
    status: 201,
    description: 'Document signer created',
  })
  async create(
    @Body() request: CreateDocumentSignerRequest,
  ): Promise<CreateDocumentSignerResponse> {
    return await this.documentSignersService.create(request);
  }

  @Get()
  @ApiOperation({ summary: 'Get all document signers' })
  @ApiResponse({
    status: 200,
    description: 'List of document signers',
  })
  async findAll(): Promise<GetDocumentSignersResponse> {
    return await this.documentSignersService.findAll();
  }

  @Get('party/:partyId')
  @ApiOperation({ summary: 'Get document signers by party ID' })
  @ApiParam({ name: 'partyId', description: 'Party ID' })
  @ApiResponse({
    status: 200,
    description: 'List of document signers for the party',
  })
  async findByPartyId(
    @Param('partyId') partyId: string,
  ): Promise<GetDocumentSignersResponse> {
    return await this.documentSignersService.findByPartyId(partyId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get document signer by ID' })
  @ApiParam({ name: 'id', description: 'Document signer ID' })
  @ApiResponse({
    status: 200,
    description: 'Document signer details',
  })
  @ApiResponse({ status: 404, description: 'Document signer not found' })
  async findOne(@Param('id') id: string): Promise<GetDocumentSignerResponse> {
    return await this.documentSignersService.findOne(id);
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
