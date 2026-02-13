import { Injectable } from '@nestjs/common';
import { DocumentTemplateEntity } from '../entities/document-template.entity';
import { DocumentTemplate } from '@hsoa/hsoa-api-documents';

@Injectable()
export class DocumentTemplateConverter {
  convertToModel(entity: DocumentTemplateEntity): DocumentTemplate {
    const { ...rest } = entity;
    return { ...rest };
  }

  convertManyToModels(entities: DocumentTemplateEntity[]): DocumentTemplate[] {
    return entities.map((e) => this.convertToModel(e));
  }
}
