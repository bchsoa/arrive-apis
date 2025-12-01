import { DataSource } from 'typeorm';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';
import * as dotenv from 'dotenv';
import configuration from '../config/configuration';
import { ClientEntity } from '../modules/clients/entities/client.entity';
import { ClientTransactionEntity } from '../modules/client-transactions/entities/client-transaction.entity';

dotenv.config();

const config = configuration();
//console.log(config);

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: config.database.host,
  port: config.database.port,
  username: config.database.user,
  password: config.database.password,
  database: config.database.name,
  schema: config.database.schema,
  ssl: config.database.ssl ? { rejectUnauthorized: false } : false,
  entities: [ClientEntity, ClientTransactionEntity],
  migrations: [`${__dirname}/migrations/*.ts`],
  namingStrategy: new SnakeNamingStrategy(),
  synchronize: false,
});
