import { Injectable } from '@nestjs/common';
import { DocumentSignerEntity } from '../entities/document-signer.entity';
import { DocumentSigner } from '@hsoa/hsoa-api-documents';

@Injectable()
export class DocumentSignerConverter {
  convertToModel(entity: DocumentSignerEntity): DocumentSigner {
    const { ...rest } = entity;
    return {
      ...rest,
      documentId: entity.document.id,
    };
  }

  convertManyToModels(entities: DocumentSignerEntity[]): DocumentSigner[] {
    return entities.map((e) => this.convertToModel(e));
  }
}
