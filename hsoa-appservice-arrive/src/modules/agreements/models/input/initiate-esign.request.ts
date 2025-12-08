import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class InitiateESignRequest {
  @ApiProperty({
    description: 'Return URL to redirect after signing completion',
    example: 'arrive://agreements/complete',
  })
  @IsString()
  @IsNotEmpty()
  returnUrl: string;

  @ApiProperty({
    description: 'Email of the signer',
    example: 'buyer@example.com',
  })
  @IsString()
  @IsNotEmpty()
  email: string;

  @ApiProperty({
    description: 'First name of the signer',
    example: 'John',
  })
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @ApiProperty({
    description: 'Last name of the signer',
    example: 'Test',
  })
  @IsString()
  @IsNotEmpty()
  lastName: string;

  @ApiProperty({
    description: 'Document type code',
    example: 'BAA',
  })
  @IsString()
  @IsNotEmpty()
  documentTypeCode: string;
}
