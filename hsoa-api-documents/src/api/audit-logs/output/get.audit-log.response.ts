import { ApiProperty } from '@nestjs/swagger';
import { AuditLog } from '../audit-log.model';

export class GetAuditLogResponse {
  @ApiProperty({
    description: 'The audit log object',
    type: AuditLog,
  })
  auditLog!: AuditLog;
}
