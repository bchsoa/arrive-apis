import { IsBoolean, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateCommunicationConsentRequest {
  @ApiProperty({
    description: 'Phone number for TCPA consent',
    example: '+15551234567',
    required: false,
  })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({
    description: 'Whether TCPA consent was given',
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  tcpaConsentGiven?: boolean;
}
