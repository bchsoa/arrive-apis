import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import configuration from '../config/configuration';
import { CompanyEntity } from '../modules/companies/entities/company.entity';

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
  entities: [CompanyEntity],
  migrations: [`${__dirname}/migrations/*.ts`],
  synchronize: false,
});
