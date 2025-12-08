import { AuditLogEntity } from '../entities/audit-log.entity';
import { AuditLog } from '@hsoa/hsoa-api-documents';

export function convertAuditLogEntity(entity: AuditLogEntity): AuditLog {
  const { ...rest } = entity;
  return {
    ...rest,
  };
}

export function convertAuditLogEntities(
  entities: AuditLogEntity[],
): AuditLog[] {
  return entities.map((e) => convertAuditLogEntity(e));
}
