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
import { AuditLogConverter } from './converters/audit-log.converter';
import { BaseRepository } from '@hsoa/hsoa-library-commons';

@Injectable()
export class AuditLogsService {
  private readonly logsRepo: BaseRepository<AuditLogEntity>;

  constructor(
    @InjectRepository(AuditLogEntity)
    auditLogRepository: Repository<AuditLogEntity>,
    private readonly auditLogConverter: AuditLogConverter,
  ) {
    this.logsRepo = new BaseRepository(auditLogRepository);
  }

  async create(
    request: CreateAuditLogRequest,
  ): Promise<CreateAuditLogResponse> {
    const auditLog = this.logsRepo.create({
      ...request,
      createdBy: request.createdBy || 'system',
    });

    await this.logsRepo.save(auditLog);

    return { id: auditLog.id };
  }

  async findAll(): Promise<GetAuditLogsResponse> {
    const auditLogs: AuditLogEntity[] = await this.logsRepo.find();
    return { auditLogs: this.auditLogConverter.convertManyToModels(auditLogs) };
  }

  async findOne(id: string): Promise<GetAuditLogResponse> {
    const auditLog = await this.logsRepo.findOne({
      where: { id },
    });

    if (!auditLog) {
      throw new NotFoundException(`Audit log with ID ${id} not found`);
    }

    return { auditLog: this.auditLogConverter.convertToModel(auditLog) };
  }

  async remove(id: string): Promise<void> {
    // Soft delete: set deleted=true and deletedAt timestamp
    // update() will silently succeed if audit log doesn't exist (affected: 0)
    await this.logsRepo.update(id, {
      deleted: true,
      deletedAt: new Date(),
    });
  }
}
