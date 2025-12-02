import { AuditLogEntity } from '../entities/audit-log.entity';
import { AuditLog } from '@hsoa/hsoa-api-documents';

export function convertAuditLogEntity(input: AuditLogEntity): AuditLog {
  return Object.assign(new AuditLog(), {
    ...input,
  });
}

export function convertAuditLogEntities(input: AuditLogEntity[]): AuditLog[] {
  return input.map((e) => convertAuditLogEntity(e));
}
