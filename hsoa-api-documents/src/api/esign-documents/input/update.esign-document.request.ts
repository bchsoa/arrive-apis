import { IsString, IsOptional, IsUUID, IsJSON } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { ProviderCode } from '../../provider-code.enum';

export class UpdateEsignDocumentRequest {
  @ApiProperty({
    description: 'ID of the document being sent for electronic signature',
    example: 'uuid-1234',
  })
  @IsUUID()
  documentId!: string;

  @ApiProperty({
    description:
      'Current status of the esign process (SENT, SIGNED, DECLINED, VOIDED, etc.)',
    example: 'SENT',
  })
  @IsString()
  status!: string;

  @ApiProperty({
    description:
      'JSON string containing the request sent to the esign provider',
    example:
      '{"recipients": [{"email": "signer@example.com", "name": "John Smith"}], "documents": [...]}',
  })
  @IsJSON()
  requestJson!: string;

  @ApiProperty({
    description:
      'JSON string containing the response received from the esign provider',
    example:
      '{"envelopeId": "envelope-12345-abcde", "status": "sent", "statusDateTime": "2025-01-15T10:30:00Z"}',
    required: false,
  })
  @IsJSON()
  @IsOptional()
  responseJson?: string;
}
