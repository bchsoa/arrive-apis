import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DocumentStorageService } from './document-storage.service';
import { DocumentStorageController } from './document-storage.controller';
import { DocumentStorageEntity } from './entities/document-storage.entity';

@Module({
  imports: [TypeOrmModule.forFeature([DocumentStorageEntity])],
  controllers: [DocumentStorageController],
  providers: [DocumentStorageService],
})
export class DocumentStorageModule {}
