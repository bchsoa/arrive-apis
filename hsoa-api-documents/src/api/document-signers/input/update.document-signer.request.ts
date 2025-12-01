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
    required: false,
  })
  @IsUUID()
  @IsOptional()
  documentId?: string;

  @ApiProperty({
    description: 'Full name of the signer',
    example: 'John Smith',
    required: false,
  })
  @IsString()
  @IsOptional()
  signerName?: string;

  @ApiProperty({
    description: 'Email address of the signer',
    example: 'john.smith@example.com',
    required: false,
  })
  @IsEmail()
  @IsOptional()
  signerEmail?: string;

  @ApiProperty({
    description: 'Phone number of the signer',
    example: '+1-555-0100',
    required: false,
  })
  @IsPhoneNumber()
  @IsOptional()
  signerPhone?: string;

  @ApiProperty({
    description: 'Role of the signer',
    enum: SignerRole,
    example: SignerRole.BUYER,
    required: false,
  })
  @IsString()
  @IsOptional()
  signerRole?: SignerRole;

  @ApiProperty({
    description: 'Order in which this signer should sign (1-based)',
    example: 1,
    required: false,
  })
  @IsNumber()
  @IsOptional()
  signerOrder?: number;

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
