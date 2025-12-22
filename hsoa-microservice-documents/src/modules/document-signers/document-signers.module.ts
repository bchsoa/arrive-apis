import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DocumentEntity } from '../documents/entities/document.entity';
import { DocumentSignersService } from './document-signers.service';
import { DocumentSignersController } from './document-signers.controller';
import { DocumentSignerEntity } from './entities/document-signer.entity';

@Module({
  imports: [TypeOrmModule.forFeature([DocumentSignerEntity, DocumentEntity])],
  controllers: [DocumentSignersController],
  providers: [DocumentSignersService],
})
export class DocumentSignersModule {}
