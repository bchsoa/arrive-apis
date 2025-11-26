import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DocumentSignersService } from './document-signers.service';
import { DocumentSignersController } from './document-signers.controller';
import { DocumentSignerEntity } from './entities/document-signer.entity';

@Module({
  imports: [TypeOrmModule.forFeature([DocumentSignerEntity])],
  controllers: [DocumentSignersController],
  providers: [DocumentSignersService],
})
export class DocumentSignersModule {}
