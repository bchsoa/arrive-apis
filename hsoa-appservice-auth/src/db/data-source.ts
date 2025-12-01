import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import configuration from '../config/configuration';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';

dotenv.config();

const config = configuration();
console.log(config);

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: config.database.host,
  port: config.database.port,
  username: config.database.user,
  password: config.database.password,
  database: config.database.name,
  schema: config.database.schema,
  ssl: config.database.ssl ? { rejectUnauthorized: false } : false,
  entities: [`${__dirname}/../modules/**/*.entity.{ts,js}`],
  namingStrategy: new SnakeNamingStrategy(),
  migrations: [`${__dirname}/migrations/*.{ts,js}`],
  synchronize: false,
});
