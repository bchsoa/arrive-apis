import { Module } from '@nestjs/common';
import { ClientsService } from './clients.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClientEntity } from './entities/client.entity';
import { ClientsController } from './clients.controller';
import { AuthModule } from '@hsoa/hsoa-library-auth';
import { ClientConverter } from './converter/clients.converter';

@Module({
  imports: [TypeOrmModule.forFeature([ClientEntity]), AuthModule],
  controllers: [ClientsController],
  providers: [ClientsService, ClientConverter],
  exports: [ClientConverter],
})
export class ClientsModule {}
