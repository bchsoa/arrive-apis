import { AuditLogEntity } from '../entities/audit-log.entity';
import { AuditLogModel } from '@hsoa/hsoa-api-documents';

export function convertAuditLogEntity(input: AuditLogEntity): AuditLogModel {
  const model = new AuditLogModel();
  model.id = input.id;
  model.createdBy = input.createdBy;
  model.createdAt = input.createdAt;
  model.updatedAt = input.updatedAt;
  model.tableName = input.tableName;
  model.tablePrimaryId = input.tablePrimaryId;
  model.action = input.action;
  model.changeSummary = input.changeSummary;
  model.oldDataJson = input.oldDataJson;
  model.newDataJson = input.newDataJson;
  return model;
}

export function convertAuditLogEntities(
  input: AuditLogEntity[],
): AuditLogModel[] {
  return input.map((e) => convertAuditLogEntity(e));
}
