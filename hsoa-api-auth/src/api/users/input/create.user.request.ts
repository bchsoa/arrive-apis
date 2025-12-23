import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsEmail, IsOptional, IsBoolean } from 'class-validator';

export class CreateUserRequest {
  @ApiProperty({ description: 'Authentication provider' })
  @IsNotEmpty()
  provider: string;

  @ApiProperty({ description: 'Username' })
  @IsNotEmpty()
  username: string;

  @ApiProperty({ description: 'Password (will be hashed)' })
  @IsNotEmpty()
  password: string;

  @ApiProperty({ description: 'First name', required: false })
  @IsOptional()
  firstName?: string;

  @ApiProperty({ description: 'Middle name', required: false })
  @IsOptional()
  middleName?: string;

  @ApiProperty({ description: 'Last name', required: false })
  @IsOptional()
  lastName?: string;

  @ApiProperty({ description: 'Display name', required: false })
  @IsOptional()
  displayName?: string;

  @ApiProperty({ description: 'Email address' })
  @IsNotEmpty()
  @IsEmail()
  email: string;

  @ApiProperty({ description: 'Phone number', required: false })
  @IsOptional()
  phone?: string;

  @ApiProperty({ description: 'Address line 1', required: false })
  @IsOptional()
  address1?: string;

  @ApiProperty({ description: 'Address line 2', required: false })
  @IsOptional()
  address2?: string;

  @ApiProperty({ description: 'City', required: false })
  @IsOptional()
  city?: string;

  @ApiProperty({ description: 'State', required: false })
  @IsOptional()
  state?: string;

  @ApiProperty({ description: 'Postal code', required: false })
  @IsOptional()
  postalCode?: string;

  @ApiProperty({ description: 'Source system' })
  @IsNotEmpty()
  sourceSystem: string;

  @ApiProperty({ description: 'ID from Auth Provider', required: false })
  @IsOptional()
  sub?: string;

  @ApiProperty({
    description: 'Whether the user is verified',
    required: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  verified?: boolean;

  @ApiProperty({
    description: 'Whether the user is enabled',
    required: false,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}
