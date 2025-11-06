import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import configuration from '../config/configuration';
import { CompanyEntity } from '../modules/companies/entities/company.entity';
import { AgentEntity } from '../modules/agents/entities/agent.entity';
import { PartyEntity } from '../modules/parties/entities/party.entity';
import { BrokerageTransactionEntity } from '../modules/transactions/entities/transaction.entity';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';
import { BrokerageTransactionAgreementEntity } from '../modules/transactions/entities/transaction-agreement.entity';
import { BrokerageTransactionDocumentEntity } from '../modules/transactions/entities/transaction-document.entity';
import { AgentLicenseEntity } from '../modules/agents/entities/agent-license.entity';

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
  entities: [
    AgentEntity,
    AgentLicenseEntity,
    CompanyEntity,
    PartyEntity,
    BrokerageTransactionEntity,
    BrokerageTransactionAgreementEntity,
    BrokerageTransactionDocumentEntity,
  ],
  namingStrategy: new SnakeNamingStrategy(),
  migrations: [`${__dirname}/migrations/*.ts`],
  synchronize: false,
});
