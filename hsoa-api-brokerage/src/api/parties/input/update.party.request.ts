import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
} from 'class-validator';
import { PartyType } from '../party-type.enum';

export class UpdatePartyRequest {
  @ApiProperty({
    description: 'ID of the party being updated',
  })
  @IsString()
  id: string;

  @ApiProperty({ description: 'The brokerage transaction id' })
  @IsOptional()
  @IsString()
  brokerageTransactionId?: string;

  @ApiProperty({ description: 'The user id that this party is related to' })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiProperty({ description: 'Party first name' })
  @IsOptional()
  @IsString()
  firstName?: string;

  @ApiProperty({ description: 'Party last name' })
  @IsOptional()
  @IsString()
  lastName?: string;

  @ApiProperty({ description: 'Party email address' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiProperty({ description: 'Party phone number' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ description: 'Party address line 1' })
  @IsOptional()
  @IsString()
  address1?: string;

  @ApiProperty({ description: 'Party address line 2' })
  @IsOptional()
  @IsString()
  address2?: string;

  @ApiProperty({ description: 'Party city' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiProperty({ description: 'Party state' })
  @IsOptional()
  @IsString()
  state?: string;

  @ApiProperty({ description: 'Party postal code' })
  @IsOptional()
  @IsString()
  postalCode?: string;

  @ApiProperty({ description: 'Party type' })
  @IsEnum(PartyType)
  @IsOptional()
  partyType?: PartyType;

  @ApiProperty({ description: 'Is the Party verified' })
  @IsOptional()
  @IsBoolean()
  verified?: boolean;

  @ApiProperty({ description: 'Is the Party enabled' })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}
