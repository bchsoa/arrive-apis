import { ApiProperty } from '@nestjs/swagger';
import { AuditLog } from '../audit-log.model';

export class GetAuditLogsResponse {
  @ApiProperty({
    description: 'Array of audit logs',
    type: [AuditLog],
  })
  auditLogs!: AuditLog[];
}
