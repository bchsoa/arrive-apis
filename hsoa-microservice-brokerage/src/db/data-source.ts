import { DataSource } from 'typeorm';
import { CompanyEntity } from '../companies/entities/company.entity';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: 'localhost',
  port: 5432,
  username: 'brokerage_admin',
  password: 'brokerage_admin',
  database: 'brokerage_db',
  entities: [CompanyEntity],
  migrations: [`${__dirname}/migrations/*.ts`],
  synchronize: false,
});
