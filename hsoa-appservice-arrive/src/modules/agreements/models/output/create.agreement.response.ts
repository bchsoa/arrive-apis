import { ApiProperty } from '@nestjs/swagger';
import { Transaction } from '../transaction.model';
import { Buyer } from '../buyer.model';

export class CreateAgreementResponse {
  @ApiProperty({
    description: 'Transaction information',
    type: () => Transaction,
  })
  transaction: Transaction;

  @ApiProperty({
    description: 'Buyer information',
    type: () => Buyer,
  })
  buyer: Buyer;
}
