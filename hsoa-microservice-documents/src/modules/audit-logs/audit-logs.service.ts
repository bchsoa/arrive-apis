import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CreateAuditLogRequest,
  CreateAuditLogResponse,
  GetAuditLogsResponse,
  GetAuditLogResponse,
} from '@hsoa/hsoa-api-documents';
import { AuditLogEntity } from './entities/audit-log.entity';
import {
  convertAuditLogEntity,
  convertAuditLogEntities,
} from './converters/audit-log.converter';

@Injectable()
export class AuditLogsService {
  constructor(
    @InjectRepository(AuditLogEntity)
    private auditLogRepository: Repository<AuditLogEntity>,
  ) {}

  async create(
    request: CreateAuditLogRequest,
  ): Promise<CreateAuditLogResponse> {
    const auditLog = new AuditLogEntity();
    auditLog.tableName = request.tableName;
    auditLog.tablePrimaryId = request.tablePrimaryId;
    auditLog.action = request.action;
    auditLog.changeSummary = request.changeSummary;
    if (request.oldDataJson !== undefined)
      auditLog.oldDataJson = request.oldDataJson;
    if (request.newDataJson !== undefined)
      auditLog.newDataJson = request.newDataJson;
    auditLog.createdBy = request.createdBy || 'system';

    await this.auditLogRepository.save(auditLog);

    const response = new CreateAuditLogResponse();
    response.id = auditLog.id;
    return response;
  }

  async findAll(): Promise<GetAuditLogsResponse> {
    const auditLogs: AuditLogEntity[] = await this.auditLogRepository.find();
    const response = new GetAuditLogsResponse();
    response.auditLogs = convertAuditLogEntities(auditLogs);
    return response;
  }

  async findOne(id: string): Promise<GetAuditLogResponse> {
    const auditLog = await this.auditLogRepository.findOne({
      where: { id },
    });

    if (!auditLog) {
      throw new NotFoundException(`Audit log with ID ${id} not found`);
    }

    const response = new GetAuditLogResponse();
    response.auditLog = convertAuditLogEntity(auditLog);
    return response;
  }

  async remove(id: string): Promise<void> {
    const auditLog = await this.auditLogRepository.findOne({
      where: { id },
    });

    if (!auditLog) {
      throw new NotFoundException(`Audit log with ID ${id} not found`);
    }

    auditLog.deleted = true;
    auditLog.deletedAt = new Date();
    await this.auditLogRepository.save(auditLog);
  }
}
