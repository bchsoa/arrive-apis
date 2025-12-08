import { IsString, IsOptional, IsJSON } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateAuditLogRequest {
  @ApiProperty({
    description: 'User who performed the action',
    example: 'user@example.com',
  })
  @IsString()
  createdBy!: string;

  @ApiProperty({
    description: 'Name of the table being audited',
    example: 'documents',
  })
  @IsString()
  tableName!: string;

  @ApiProperty({
    description: 'Primary ID of the record in the table',
    example: 'uuid-1234',
  })
  @IsString()
  tablePrimaryId!: string;

  @ApiProperty({
    description: 'Action performed (CREATE, UPDATE, DELETE, etc.)',
    example: 'UPDATE',
  })
  @IsString()
  action!: string;

  @ApiProperty({
    description: 'Summary of changes',
    example: 'Updated document title',
  })
  @IsString()
  changeSummary!: string;

  @ApiProperty({
    description: 'JSON string of old data before change',
    required: false,
  })
  @IsJSON()
  @IsOptional()
  oldDataJson?: string;

  @ApiProperty({
    description: 'JSON string of new data after change',
    required: false,
  })
  @IsJSON()
  @IsOptional()
  newDataJson?: string;
}
