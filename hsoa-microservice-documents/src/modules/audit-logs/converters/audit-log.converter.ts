import { Injectable } from '@nestjs/common';
import { AuditLogEntity } from '../entities/audit-log.entity';
import { AuditLog } from '@hsoa/hsoa-api-documents';

@Injectable()
export class AuditLogConverter {
  convertToModel(entity: AuditLogEntity): AuditLog {
    const { ...rest } = entity;
    return {
      ...rest,
    };
  }

  convertManyToModels(entities: AuditLogEntity[]): AuditLog[] {
    return entities.map((e) => this.convertToModel(e));
  }
}
