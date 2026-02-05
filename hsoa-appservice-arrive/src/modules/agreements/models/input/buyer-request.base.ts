import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsPhoneNumber,
  IsString,
} from 'class-validator';

export abstract class BuyerRequest {
  @ApiProperty({
    description: 'First name',
    example: 'John',
  })
  @IsNotEmpty()
  @IsString()
  firstName: string;

  @ApiProperty({
    description: 'Last name',
    example: 'Doe',
  })
  @IsNotEmpty()
  @IsString()
  lastName: string;

  @ApiProperty({
    description: 'Email address',
    example: 'john@doe.com',
  })
  @IsNotEmpty()
  @IsEmail()
  email: string;

  @ApiProperty({
    description: 'Phone number',
    example: '+15555555555',
  })
  @IsNotEmpty()
  @IsPhoneNumber()
  phone: string;

  @ApiProperty({
    description: 'Address line one',
    example: '1111 1st st',
  })
  @IsNotEmpty()
  @IsString()
  addressOne: string;

  @ApiProperty({
    description: 'Address line two',
    example: 'Suite 1',
    required: false,
  })
  @IsOptional()
  @IsString()
  addressTwo?: string;

  @ApiProperty({
    description: 'City',
    example: 'Wichita',
  })
  @IsNotEmpty()
  @IsString()
  city: string;

  @ApiProperty({
    description: 'State',
    example: 'Kansas',
  })
  @IsNotEmpty()
  @IsString()
  state: string;

  @ApiProperty({
    description: 'Postal code',
    example: '67205',
  })
  @IsNotEmpty()
  @IsString()
  postalCode: string;

  get address(): string {
    const parts: string[] = [];

    if (this.streetAddress) {
      parts.push(this.streetAddress);
    }

    if (this.cityStateZip) {
      parts.push(this.cityStateZip);
    }

    return parts.join(', ');
  }

  get streetAddress(): string | null {
    if (!this.addressOne) {
      return null;
    }
    return this.addressTwo
      ? `${this.addressOne}, ${this.addressTwo}`
      : this.addressOne;
  }

  get cityStateZip(): string | null {
    if (!this.city || !this.state || !this.postalCode) {
      return null;
    }
    return `${this.city}, ${this.state} ${this.postalCode}`;
  }
}
