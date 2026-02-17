import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DocumentEntity } from '../documents/entities/document.entity';
import { EsignDocumentEntity } from '../esign-documents/entities/esign-document.entity';
import { DocumentSignersService } from './document-signers.service';
import { DocumentSignersController } from './document-signers.controller';
import { DocumentSignerEntity } from './entities/document-signer.entity';
import { DocumentSignerConverter } from './converters/document-signer.converter';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      DocumentSignerEntity,
      DocumentEntity,
      EsignDocumentEntity,
    ]),
  ],
  controllers: [DocumentSignersController],
  providers: [DocumentSignersService, DocumentSignerConverter],
  exports: [DocumentSignersService],
})
export class DocumentSignersModule {}
