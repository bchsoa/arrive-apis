import { CreateAuditLogRequest } from './input/create.audit-log.request';
import { CreateAuditLogResponse } from './output/create.audit-log.response';
import { GetAuditLogResponse } from './output/get.audit-log.response';
import { GetAuditLogsResponse } from './output/get.audit-logs.response';

export abstract class AuditLogOperations {
  abstract create(
    request: CreateAuditLogRequest,
  ): Promise<CreateAuditLogResponse>;
  abstract findAll(): Promise<GetAuditLogsResponse>;
  abstract findOne(id: string): Promise<GetAuditLogResponse>;
  abstract remove(id: string): Promise<void>;
}
