import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty } from 'class-validator';

export class SendLinkRequest {
  @ApiProperty({
    description: 'The hashed ID for the agreement',
    example: '',
  })
  @IsNotEmpty()
  id: string;
}
