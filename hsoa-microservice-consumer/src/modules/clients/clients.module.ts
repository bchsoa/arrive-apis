import { Module } from '@nestjs/common';
import { ClientsService } from './clients.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClientEntity } from './entities/client.entity';
import { ClientsController } from './clients.controller';
import { AuthModule } from '@hsoa/hsoa-library-auth';

@Module({
  imports: [TypeOrmModule.forFeature([ClientEntity]), AuthModule],
  controllers: [ClientsController],
  providers: [ClientsService],
})
export class ClientsModule {}
