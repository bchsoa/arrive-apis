import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EsignDocumentsService } from './esign-documents.service';
import { EsignDocumentsController } from './esign-documents.controller';
import { EsignDocumentEntity } from './entities/esign-document.entity';

@Module({
  imports: [TypeOrmModule.forFeature([EsignDocumentEntity])],
  controllers: [EsignDocumentsController],
  providers: [EsignDocumentsService],
})
export class EsignDocumentsModule {}
