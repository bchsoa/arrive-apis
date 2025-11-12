import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';
import { ClientEntity } from '../../clients/entities/client.entity';

@Entity('client_transactions')
export class ClientTransactionEntity extends BaseEntity {
  @Column()
  globalTransactionId?: string; //TODO: tie to CDP global_transaction table
  _;
  @ManyToOne(() => ClientEntity, (cli) => cli.clientTransactions)
  @JoinColumn({
    name: 'client_id',
    foreignKeyConstraintName: 'fk_client_transactions_client_id',
  })
  client: ClientEntity;
}
