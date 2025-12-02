import { DocumentSignerEntity } from '../entities/document-signer.entity';
import { DocumentSigner } from '@hsoa/hsoa-api-documents';
import { SignerRole } from '@hsoa/hsoa-api-documents';

export function convertDocumentSignerEntity(
  input: DocumentSignerEntity,
): DocumentSigner {
  return Object.assign(new DocumentSigner(), {
    ...input,
    documentId: input.documentId.id,
    signerRole: SignerRole[input.signerRole],
  });
}

export function convertDocumentSignerEntities(
  input: DocumentSignerEntity[],
): DocumentSigner[] {
  return input.map((e) => convertDocumentSignerEntity(e));
}
