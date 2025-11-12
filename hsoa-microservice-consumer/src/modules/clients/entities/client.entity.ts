import { Column, Entity, OneToMany } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';
import { ClientTransactionEntity } from '../../client-transactions/entities/client-transaction.entity';

@Entity('clients')
export class ClientEntity extends BaseEntity {
  @Column('uuid')
  userId?: string; //TODO: FK to auth DB and NOT Nullable

  @OneToMany(
    () => ClientTransactionEntity,
    (clientTransaction) => clientTransaction.client,
  )
  clientTransactions: ClientTransactionEntity[];
}
