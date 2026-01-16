import { ApiProperty } from '@nestjs/swagger';
import { TransactionAgreementStatus } from '@hsoa/hsoa-api-brokerage';

export class TransactionAgreement {
  @ApiProperty({
    description: 'Unique identifier for the agreement',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id: string;

  @ApiProperty({
    description: 'Additional agreement data in JSON format',
    example: '{"terms": "Standard terms apply"}',
    required: false,
  })
  data?: string;

  @ApiProperty({
    description: 'Agreement start date',
    example: '2025-01-01T00:00:00.000Z',
  })
  startDate: Date;

  @ApiProperty({
    description: 'Agreement end date',
    example: '2026-01-01T00:00:00.000Z',
  })
  endDate: Date;

  @ApiProperty({
    description: 'Date and time when the agreement was signed',
    example: '2025-01-15T14:30:00.000Z',
    required: false,
  })
  signedAt?: Date;

  @ApiProperty({
    description: 'Date and time when the agreement was created',
    example: '2025-01-01T10:00:00.000Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Current status of the agreement',
    enum: TransactionAgreementStatus,
    example: TransactionAgreementStatus.ACTIVE,
  })
  status: TransactionAgreementStatus;
}
