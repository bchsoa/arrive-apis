import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * Request body for initiating buyer signing.
 * Only requires returnUrl since buyer info is looked up from the hash.
 */
export class InitiateBuyerSigningRequest {
  @ApiProperty({
    description: 'Return URL to redirect after signing completion',
    example: 'arrive://agreements/complete',
  })
  @IsString()
  @IsNotEmpty()
  returnUrl: string;
}
