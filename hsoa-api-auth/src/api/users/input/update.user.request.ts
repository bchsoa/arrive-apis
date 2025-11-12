import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsEmail, IsBoolean } from 'class-validator';

export class UpdateUserRequest {
  @ApiProperty({ description: 'Authentication provider', required: false })
  @IsOptional()
  provider?: string;

  @ApiProperty({ description: 'Username', required: false })
  @IsOptional()
  username?: string;

  @ApiProperty({ description: 'Password (will be hashed)', required: false })
  @IsOptional()
  password?: string;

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

  @ApiProperty({ description: 'Email address', required: false })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiProperty({ description: 'Phone number', required: false })
  @IsOptional()
  phone?: string;

  @ApiProperty({ description: 'Source system', required: false })
  @IsOptional()
  sourceSystem?: string;

  @ApiProperty({ description: 'Whether the user is verified', required: false })
  @IsOptional()
  @IsBoolean()
  verified?: boolean;

  @ApiProperty({ description: 'Whether the user is enabled', required: false })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}
