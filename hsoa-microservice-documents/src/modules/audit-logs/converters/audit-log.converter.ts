import { AuditLogEntity } from '../entities/audit-log.entity';
import { AuditLog } from '@hsoa/hsoa-api-documents';

export function convertAuditLogEntity(entity: AuditLogEntity): AuditLog {
  return Object.assign(new AuditLog(), {
    ...entity,
  });
}

export function convertAuditLogEntities(
  entities: AuditLogEntity[],
): AuditLog[] {
  return entities.map((e) => convertAuditLogEntity(e));
}
