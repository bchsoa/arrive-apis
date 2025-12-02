import { DocumentEntity } from '../entities/document.entity';
import { Document } from '@hsoa/hsoa-api-documents';
import { BusinessType } from '@hsoa/hsoa-api-documents';

export function convertDocumentEntity(input: DocumentEntity): Document {
  return Object.assign(new Document(), {
    ...input,
    businessType: BusinessType[input.businessType],
  });
}

export function convertDocumentEntities(input: DocumentEntity[]): Document[] {
  return input.map((e) => convertDocumentEntity(e));
}
