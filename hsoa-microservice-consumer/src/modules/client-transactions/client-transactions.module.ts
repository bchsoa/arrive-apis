import { Module } from '@nestjs/common';
import { ClientTransactionsService } from './client-transactions.service';
import { ClientTransactionsController } from './client-transactions.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClientTransactionEntity } from './entities/client-transaction.entity';
import { AuthModule } from '@hsoa/hsoa-library-auth';
import { ClientTransactionConverter } from './converter/client-transactions.converter';
import { ClientsModule } from '../clients/clients.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([ClientTransactionEntity]),
    AuthModule,
    ClientsModule,
  ],
  controllers: [ClientTransactionsController],
  providers: [ClientTransactionsService, ClientTransactionConverter],
})
export class ClientTransactionsModule {}
