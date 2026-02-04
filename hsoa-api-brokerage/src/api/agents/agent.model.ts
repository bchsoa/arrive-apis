import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsPhoneNumber,
  IsString,
} from 'class-validator';
import { Company } from '../companies/company.model';
import { Office } from '../offices/office.model';
import { AgentCommunicationPreference } from './agent-communication-preference.enum';
import { AgentLicense } from './agent-license.model';

export class Agent {
  @ApiProperty({
    description: 'Unique identifier for the agent',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsString()
  @IsNotEmpty()
  id: string;

  @ApiProperty({
    description: 'Reference to the authenticated User',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsString()
  @IsNotEmpty()
  userId: string;

  @ApiProperty({
    description: 'Agent first name',
    example: 'Jane',
  })
  @IsNotEmpty()
  @IsString()
  firstName: string;

  @ApiProperty({
    description: 'Agent middle name',
    example: 'Marie',
    required: false,
  })
  @IsOptional()
  @IsString()
  middleName?: string;

  @ApiProperty({
    description: 'Agent last name',
    example: 'Smith',
  })
  @IsNotEmpty()
  @IsString()
  lastName: string;

  @ApiProperty({
    description: 'Agent email address',
    example: 'jane.smith@realty.com',
  })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({
    description: 'Agent phone number',
    example: '+15035551234',
  })
  @IsPhoneNumber()
  @IsNotEmpty()
  phone: string;

  @ApiProperty({
    description: 'Agent address line one',
    example: '123 Main St',
    required: false,
  })
  @IsOptional()
  @IsString()
  addressOne?: string;

  @ApiProperty({
    description: 'Agent address line two',
    example: 'Suite 200',
    required: false,
  })
  @IsOptional()
  @IsString()
  addressTwo?: string;

  @ApiProperty({
    description: 'Agent city',
    example: 'Portland',
    required: false,
  })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiProperty({
    description: 'Agent state',
    example: 'Oregon',
    required: false,
  })
  @IsOptional()
  @IsString()
  state?: string;

  @ApiProperty({
    description: 'Agent postal code',
    example: '97201',
    required: false,
  })
  @IsOptional()
  @IsString()
  postalCode?: string;

  @ApiProperty({
    description: 'Additional notes about the agent',
    example: 'Licensed since 2010',
  })
  @IsNotEmpty()
  @IsString()
  notes: string;

  @ApiProperty({ description: 'Commission percentage', required: false })
  commissionPercentage?: number;

  @ApiProperty({
    description:
      'Determines who affiliates should reach out to first regarding additional services',
    enum: AgentCommunicationPreference,
    required: false,
  })
  communicationPreference?: AgentCommunicationPreference;

  @ApiProperty({ description: 'Default flat fee commission', required: false })
  flatFeeCommission?: number;

  @ApiProperty({
    description: 'The company the agent works for. Also known as the Brokerage',
    example: 'Sabre',
  })
  @IsOptional()
  company?: Company | null;

  @ApiProperty({
    description: 'The offices the agent works at.',
    example: 'Michael Scott Paper',
  })
  @IsOptional()
  @IsArray()
  offices?: Office[];

  @ApiProperty({
    description: 'The office of the agent works for.',
    example: 'BR123456789',
  })
  license?: AgentLicense | null;
}
