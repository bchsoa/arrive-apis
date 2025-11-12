import { ApiProperty } from '@nestjs/swagger';

export class CreateClientTransactionRequest {
  /*
  //TODO: modify when global_transactions table is built
  @ApiProperty({
    description: 'global transaction ID',
    }
  )
  globalTransactionId?: string;
*/

  @ApiProperty({
    description: 'client ID',
  })
  clientId: string;
}
