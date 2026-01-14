import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class UpdateBrokerageTransactionDocumentRequest {
  @ApiProperty({
    description: 'Document Name',
    example: 'Buyer Agency Agreement',
  })
  @IsString()
  documentName?: string;

  @ApiProperty({
    description: 'Document Type ID',
    example: 'a750bfc8-c98f-406f-9fe6-3dbc2985de4a',
  })
  @IsString()
  documentTypeId?: string;
}
