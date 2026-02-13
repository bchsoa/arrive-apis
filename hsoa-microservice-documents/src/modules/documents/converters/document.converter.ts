import { Injectable } from '@nestjs/common';
import { DocumentEntity } from '../entities/document.entity';
import { Document } from '@hsoa/hsoa-api-documents';

@Injectable()
export class DocumentConverter {
  convertToModel(entity: DocumentEntity): Document {
    return Object.assign(new Document(), {
      ...entity,
    });
  }

  convertManyToModels(entities: DocumentEntity[]): Document[] {
    return entities.map((e) => this.convertToModel(e));
  }
}
