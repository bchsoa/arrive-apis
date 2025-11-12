import { Module } from '@nestjs/common';
import { ClientsModule } from '../clients/clients.module';
import { ClientTransactionsModule } from '../client-transactions/client-transactions.module';

@Module({
  imports: [ClientsModule, ClientTransactionsModule],
})
export class ConsumerModule {}
