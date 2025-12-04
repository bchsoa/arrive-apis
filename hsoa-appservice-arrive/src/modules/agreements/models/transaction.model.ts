import { ApiProperty } from '@nestjs/swagger';
// import { Party } from './party.model';

export class Transaction {
  @ApiProperty({
    description: 'Unique identifier for the transaction',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id: string;

  /*@ApiProperty({
    description: 'List of parties involved in the transaction',
    type: () => [Party],
    isArray: true,
  })
  parties: Party[];*/

  @ApiProperty({
    description: 'Property address for the transaction',
    example: '111 1st St Wichita, KS 67205',
  })
  address: string;

  @ApiProperty({
    description: 'Date when the transaction was closed',
    example: '2025-01-15T00:00:00.000Z',
  })
  closedDate: Date;

  @ApiProperty({
    description: 'Reason why the transaction was closed',
    example: 'Property Purchased',
  })
  closedReason: string;

  @ApiProperty({
    description: 'Current status of the transaction',
    example: 'COMPLETED',
  })
  status: string;

  @ApiProperty({
    description: 'ID of the user who created this transaction',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  createdBy: string;

  @ApiProperty({
    description: 'Timestamp when the transaction was created',
    example: '2025-01-01T00:00:00.000Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'ID of the user who last updated this transaction',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  updatedBy: string;

  @ApiProperty({
    description: 'Timestamp when the transaction was last updated',
    example: '2025-01-15T10:30:00.000Z',
  })
  updatedAt: Date;

  @ApiProperty({
    description: 'Timestamp when the transaction was deleted (soft delete)',
    example: '2025-02-01T00:00:00.000Z',
    required: false,
  })
  deletedAt?: Date;

  @ApiProperty({
    description: 'Indicates if the transaction is deleted',
    example: false,
    default: false,
  })
  deleted: boolean = false;
}
