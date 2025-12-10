import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@hsoa/hsoa-library-config';
import { StorageModule } from '@hsoa/hsoa-library-storage';
import { DocumentStorageService } from './document-storage.service';
import { DocumentStorageController } from './document-storage.controller';
import { DocumentStorageEntity } from './entities/document-storage.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([DocumentStorageEntity]),
    ConfigModule,
    StorageModule,
  ],
  controllers: [DocumentStorageController],
  providers: [DocumentStorageService],
  exports: [DocumentStorageService],
})
export class DocumentStorageModule {}
