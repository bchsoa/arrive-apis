import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsPhoneNumber,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { CreateCoBuyerRequest } from './create-cobuyer.request';

export class CreateBuyerRequest {
  @ApiProperty({
    description: 'Buyer first name',
    example: 'John',
  })
  @IsNotEmpty()
  firstName: string;

  @ApiProperty({
    description: 'Buyer last name',
    example: 'Doe',
  })
  @IsNotEmpty()
  lastName: string;

  @ApiProperty({
    description: 'Buyer email address',
    example: 'john@doe.com',
  })
  @IsNotEmpty()
  @IsEmail()
  email: string;

  @ApiProperty({
    description: 'Buyer phone number',
    example: '+15555555555',
  })
  @IsNotEmpty()
  @IsPhoneNumber()
  phone: string;

  @ApiProperty({
    description: 'Buyer address one',
    example: '1111 1st st',
  })
  @IsNotEmpty()
  addressOne: string;

  @ApiProperty({
    description: 'Buyer address two',
    example: 'Suite 1',
    required: false,
  })
  @IsOptional()
  addressTwo?: string;

  @ApiProperty({
    description: 'Buyer city',
    example: 'Wichita',
  })
  @IsNotEmpty()
  city: string;

  @ApiProperty({
    description: 'Buyer state',
    example: 'Kansas',
  })
  @IsNotEmpty()
  state: string;

  @ApiProperty({
    description: 'Buyer postal code',
    example: '67205',
  })
  @IsNotEmpty()
  postalCode: string;

  @ApiProperty({
    description: 'Co-buyers',
    type: [CreateCoBuyerRequest],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateCoBuyerRequest)
  coBuyers?: CreateCoBuyerRequest[];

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
