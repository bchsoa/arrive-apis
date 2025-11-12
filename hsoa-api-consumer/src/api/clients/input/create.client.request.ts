import { ApiProperty } from '@nestjs/swagger';
//import { IsNotEmpty, IsBoolean, IsEmail } from 'class-validator';

export class CreateClientRequest {
  @ApiProperty({
    description: 'user ID',
  })
  userId?: string; //TODO: FK to auth DB and NOT Nullable
}
