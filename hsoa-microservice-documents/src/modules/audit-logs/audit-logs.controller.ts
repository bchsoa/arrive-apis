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
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
} from '@nestjs/swagger';
import {
  CreateAuditLogRequest,
  CreateAuditLogResponse,
  GetAuditLogsResponse,
  GetAuditLogResponse,
  AuditLogOperations,
} from '@hsoa/hsoa-api-documents';
import { LocationHeaderInterceptor } from '@hsoa/hsoa-library-commons';
import { AuditLogsService } from './audit-logs.service';

@ApiTags('Audit Logs')
@Controller('/api/v1/documents/audit-logs')
export class AuditLogsController implements AuditLogOperations {
  constructor(private readonly auditLogsService: AuditLogsService) {}

  @Post()
  @HttpCode(201)
  @UseInterceptors(
    new LocationHeaderInterceptor('/api/v1/documents/audit-logs'),
  )
  @ApiOperation({ summary: 'Create new audit log' })
  @ApiBody({ type: CreateAuditLogRequest })
  @ApiResponse({
    status: 201,
    description: 'Audit log created',
    type: CreateAuditLogResponse,
  })
  async create(
    @Body() request: CreateAuditLogRequest,
  ): Promise<CreateAuditLogResponse> {
    const result = await this.auditLogsService.create({ ...request });
    return { ...result };
  }

  @Get()
  @ApiOperation({ summary: 'Get all audit logs' })
  @ApiResponse({
    status: 200,
    description: 'List of audit logs',
    type: GetAuditLogsResponse,
  })
  async findAll(): Promise<GetAuditLogsResponse> {
    const result = await this.auditLogsService.findAll();
    return Array.isArray(result) ? result.map((r) => ({ ...r })) : { ...result };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get audit log by ID' })
  @ApiParam({ name: 'id', description: 'Audit log ID' })
  @ApiResponse({
    status: 200,
    description: 'Audit log details',
    type: GetAuditLogResponse,
  })
  @ApiResponse({ status: 404, description: 'Audit log not found' })
  async findOne(@Param('id') id: string): Promise<GetAuditLogResponse> {
    const result = await this.auditLogsService.findOne(id);
    return { ...result };
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete audit log' })
  @ApiParam({ name: 'id', description: 'Audit log ID' })
  @ApiResponse({ status: 204, description: 'Audit log deleted' })
  @ApiResponse({ status: 404, description: 'Audit log not found' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.auditLogsService.remove(id);
  }
}
