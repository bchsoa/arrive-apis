import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUUID } from 'class-validator';

export class CreateBrokerageTransactionDocumentRequest {
  @ApiProperty({
    description: 'Transaction ID',
    example: 'a750bfc8-c98f-406f-9fe6-3dbc2985de4a',
  })
  @IsString()
  @IsUUID()
  transactionId: string;

  @ApiProperty({
    description: 'Document ID',
    example: 'a750bfc8-c98f-406f-9fe6-3dbc2985de4a',
  })
  @IsString()
  @IsUUID()
  documentId: string;

  @ApiProperty({
    description: 'Document Name',
    example: 'Buyer Agency Agreement',
  })
  @IsString()
  documentName: string;

  @ApiProperty({
    description: 'Document Type ID',
    example: 'a750bfc8-c98f-406f-9fe6-3dbc2985de4a',
  })
  @IsString()
  @IsUUID()
  documentTypeId: string;
}
