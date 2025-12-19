import {
  IsString,
  IsUUID,
  IsNumber,
  IsEmail,
  IsPhoneNumber,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { SignerRole } from '../signer-role.enum';

export class CreateDocumentSignerRequest {
  @ApiProperty({
    description: 'Document ID that this signer is signing',
    example: 'uuid-1234',
  })
  @IsUUID()
  documentId: string;

  @ApiProperty({
    description: 'Party ID of the signer',
    example: 'uuid-5678',
  })
  @IsUUID()
  partyId: string;

  @ApiProperty({
    description: 'Signer Name',
    example: 'John Doe',
  })
  @IsString()
  signerName: string;

  @ApiProperty({
    description: 'Signer Email',
    example: 'signer@email.com',
  })
  @IsEmail()
  signerEmail: string;

  @ApiProperty({
    description: 'Signer Phone Number',
    example: '+13456678433',
  })
  @IsPhoneNumber()
  signerPhone: string;

  @ApiProperty({
    description: 'Role of the signer',
    enum: SignerRole,
    example: SignerRole.BUYER,
  })
  @IsString()
  signerRole: SignerRole;

  @ApiProperty({
    description: 'Order in which this signer should sign (1-based)',
    example: 1,
  })
  @IsNumber()
  signerOrder: number;

  @ApiProperty({
    description: 'User who created this signer record',
    example: 'admin@example.com',
    required: false,
  })
  @IsString()
  createdBy: string;
}
