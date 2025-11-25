import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsPhoneNumber,
} from 'class-validator';

export class CreateCoBuyerRequest {
  @ApiProperty({
    description: 'Co-buyer first name',
    example: 'Jane',
  })
  @IsNotEmpty()
  firstName: string;

  @ApiProperty({
    description: 'Co-buyer last name',
    example: 'Smith',
  })
  @IsNotEmpty()
  lastName: string;

  @ApiProperty({
    description: 'Co-buyer email address',
    example: 'jane@smith.com',
  })
  @IsNotEmpty()
  @IsEmail()
  email: string;

  @ApiProperty({
    description: 'Co-buyer phone number',
    example: '+15555555555',
  })
  @IsNotEmpty()
  @IsPhoneNumber()
  phone: string;

  @ApiProperty({
    description: 'Co-buyer address one',
    example: '1111 1st st',
  })
  @IsNotEmpty()
  addressOne: string;

  @ApiProperty({
    description: 'Co-buyer address two',
    example: 'Suite 1',
    required: false,
  })
  @IsOptional()
  addressTwo?: string;

  @ApiProperty({
    description: 'Co-buyer city',
    example: 'Wichita',
  })
  @IsNotEmpty()
  city: string;

  @ApiProperty({
    description: 'Co-buyer state',
    example: 'Kansas',
  })
  @IsNotEmpty()
  state: string;

  @ApiProperty({
    description: 'Co-buyer postal code',
    example: '67205',
  })
  @IsNotEmpty()
  postalCode: string;

  get address(): string {
    const parts = [this.addressOne];

    if (this.addressTwo) {
      parts.push(this.addressTwo);
    }

    parts.push(`${this.city}, ${this.state} ${this.postalCode}`);

    return parts.join(', ');
  }
}
