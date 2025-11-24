import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsPhoneNumber,
  IsString,
} from 'class-validator';

export class CreateDraftPreviewRequest {
  @ApiProperty({
    description: 'Buyer first name',
    example: 'John',
  })
  @IsNotEmpty()
  @IsString()
  buyerName: string;

  @ApiProperty({
    description: 'Buyer last name',
    example: 'Doe',
  })
  @IsNotEmpty()
  @IsString()
  lastName: string;

  @ApiProperty({
    description: 'Buyer email address',
    example: 'john.doe@example.com',
  })
  @IsNotEmpty()
  @IsEmail()
  buyerEmail: string;

  @ApiProperty({
    description: 'Buyer phone number',
    example: '+11234567890',
  })
  @IsNotEmpty()
  @IsPhoneNumber()
  phone: string;

  @ApiProperty({
    description: 'Existing envelope ID (optional)',
    example: '123abc-456def-789ghi',
    required: false,
  })
  @IsString()
  @IsOptional()
  existingEnvelopeId?: string;

  @ApiProperty({
    description: 'Whether buyer data changed since last preview',
    required: false,
    default: false,
  })
  @IsBoolean()
  @IsOptional()
  dataChanged?: boolean;
}
