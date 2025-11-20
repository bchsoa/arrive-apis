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
}
