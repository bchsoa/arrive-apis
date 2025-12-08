import { DataSource } from 'typeorm';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';

const configService = new ConfigService();
const dbConfig = configService.getDatabaseConfig('brokerage');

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
  entities: [`${__dirname}/../modules/**/*.entity.{ts,js}`],
  namingStrategy: new SnakeNamingStrategy(),
  migrations: [`${__dirname}/migrations/*.{ts,js}`],
});
