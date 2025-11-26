import {
  IsString,
  IsUUID,
  IsEmail,
  IsPhoneNumber,
  IsNumber,
  IsOptional,
  IsBoolean,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { SignerRole } from '../signer-role.enum';

export class UpdateDocumentSignerRequest {
  @ApiProperty({
    description: 'Document ID that this signer is signing',
    example: 'uuid-1234',
  })
  @IsUUID()
  documentId!: string;

  @ApiProperty({
    description: 'Whether the signer has already signed',
    example: false,
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  isSigned?: boolean;

  @ApiProperty({
    description: 'Timestamp when signer signed (if signed)',
    example: null,
    required: false,
  })
  @IsOptional()
  signedAt?: Date;
}
