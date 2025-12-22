import { Module } from '@nestjs/common';
import { ConsumerModule } from './modules/consumer/consumer.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClientsModule } from './modules/clients/clients.module';
import { ConfigModule, ConfigService } from '@hsoa/hsoa-library-config';
import { ClientTransactionsModule } from './modules/client-transactions/client-transactions.module';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';
import { ClientEntity } from './modules/clients/entities/client.entity';
import { ClientTransactionEntity } from './modules/client-transactions/entities/client-transaction.entity';
import { AuthModule } from '@hsoa/hsoa-library-auth';

@Module({
  imports: [
    ConfigModule,
    AuthModule,
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const dbConfig = configService.getDatabaseConfig('consumer');
        return {
          type: 'postgres' as const,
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
          namingStrategy: new SnakeNamingStrategy(),
          migrations: [__dirname + '/db/migrations/*.{ts,js}'],
        };
      },
    }),
    ClientsModule,
    ConsumerModule,
    ClientTransactionsModule,
  ],
})
export class AppModule {}
