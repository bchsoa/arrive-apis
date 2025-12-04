import { ApiProperty } from '@nestjs/swagger';

export class GetProfileResponse {
  @ApiProperty({ description: 'User ID' })
  userId: string;

  @ApiProperty({ description: 'First name' })
  firstName: string;

  @ApiProperty({ description: 'Last name' })
  lastName: string;

  @ApiProperty({ description: 'Email address' })
  email: string;

  @ApiProperty({ description: 'Phone number' })
  phone: string;

  @ApiProperty({ description: 'Address', required: false })
  address?: string;

  @ApiProperty({ description: 'Agent ID', required: false })
  agentId?: string;

  @ApiProperty({ description: 'Company ID', required: false })
  companyId?: string;

  @ApiProperty({ description: 'License number', required: false })
  licenseNumber?: string;

  @ApiProperty({ description: 'License state', required: false })
  licenseState?: string;

  @ApiProperty({ description: 'Commission percentage', required: false })
  commissionPercentage?: number;

  @ApiProperty({ description: 'Profile completed', default: false })
  profileCompleted: boolean;
}
