import { DataSource } from 'typeorm';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { ClientEntity } from '../modules/clients/entities/client.entity';
import { ClientTransactionEntity } from '../modules/client-transactions/entities/client-transaction.entity';

const configService = new ConfigService();
const dbConfig = configService.getDatabaseConfig('consumer');

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: dbConfig.host,
  port: dbConfig.port,
  username: dbConfig.user,
  password: dbConfig.password,
  database: dbConfig.name,
  schema: dbConfig.schema,
  ssl: dbConfig.ssl ? { rejectUnauthorized: false } : false,
  synchronize: dbConfig.synchronize,
  logging: dbConfig.logging,
  entities: [ClientEntity, ClientTransactionEntity],
  migrations: [`${__dirname}/migrations/*.ts`],
  namingStrategy: new SnakeNamingStrategy(),
});
