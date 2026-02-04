import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class AgentLicense {
  @ApiProperty({
    description: 'License number',
    example: 'SA987654321',
  })
  @IsNotEmpty()
  @IsString()
  licenseNumber: string;

  @ApiProperty({
    description: 'State where the license is issued',
    example: 'Arizona',
  })
  @IsNotEmpty()
  @IsString()
  licenseState: string;

  @ApiProperty({
    description: 'License name',
    example: 'Real Estate Salesperson',
    required: false,
  })
  @IsOptional()
  @IsString()
  licenseName?: string | null;

  @ApiProperty({
    description: 'License description',
    example: 'Active real estate license',
    required: false,
  })
  @IsOptional()
  @IsString()
  licenseDescription?: string | null;
}
