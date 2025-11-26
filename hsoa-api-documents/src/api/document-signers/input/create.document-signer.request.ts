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

export class CreateDocumentSignerRequest {
  @ApiProperty({
    description: 'Document ID that this signer is signing',
    example: 'uuid-1234',
  })
  @IsUUID()
  documentId!: string;

  @ApiProperty({
    description: 'Party ID of the signer',
    example: 'uuid-5678',
  })
  @IsUUID()
  partyId!: string;

  @ApiProperty({
    description: 'Full name of the signer',
    example: 'John Smith',
  })
  @IsString()
  signerName!: string;

  @ApiProperty({
    description: 'Email address of the signer',
    example: 'john.smith@example.com',
  })
  @IsEmail()
  signerEmail!: string;

  @ApiProperty({
    description: 'Phone number of the signer',
    example: '+1-555-666-0100',
  })
  @IsPhoneNumber()
  signerPhone!: string;

  @ApiProperty({
    description: 'Role of the signer',
    enum: SignerRole,
    example: SignerRole.BUYER,
  })
  @IsString()
  signerRole!: SignerRole;

  @ApiProperty({
    description: 'Order in which this signer should sign (1-based)',
    example: 1,
  })
  @IsNumber()
  signerOrder!: number;

  @ApiProperty({
    description: 'User who created this signer record',
    example: 'admin@example.com',
    required: false,
  })
  @IsString()
  @IsOptional()
  createdBy?: string;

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
