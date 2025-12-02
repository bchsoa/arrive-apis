import { EsignDocumentEntity } from '../entities/esign-document.entity';
import { EsignDocument } from '@hsoa/hsoa-api-documents';
import { ProviderCode } from '@hsoa/hsoa-api-documents';

export function convertEsignDocumentEntity(
  input: EsignDocumentEntity,
): EsignDocument {
  return Object.assign(new EsignDocument(), {
    ...input,
    eSignProviderCode: ProviderCode[input.eSignProviderCode],
  });
}

export function convertEsignDocumentEntities(
  input: EsignDocumentEntity[],
): EsignDocument[] {
  return input.map((e) => convertEsignDocumentEntity(e));
}
