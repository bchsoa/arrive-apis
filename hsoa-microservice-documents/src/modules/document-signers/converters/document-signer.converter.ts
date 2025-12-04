import { DocumentSignerEntity } from '../entities/document-signer.entity';
import { DocumentSigner } from '@hsoa/hsoa-api-documents';
import { SignerRole } from '@hsoa/hsoa-api-documents';

export function convertDocumentSignerEntity(
  input: DocumentSignerEntity,
): DocumentSigner {
  const output = new DocumentSigner();
  output.id = input.id;
  output.createdAt = input.createdAt;
  output.updatedAt = input.updatedAt;
  output.createdBy = input.createdBy;
  output.deleted = input.deleted;
  output.deletedAt = input.deletedAt;
  output.isSigned = input.isSigned;
  output.signedAt = input.signedAt;
  output.partyId = input.partyId;

  return output;
}

export function convertDocumentSignerEntities(
  input: DocumentSignerEntity[],
): DocumentSigner[] {
  return input.map((e) => convertDocumentSignerEntity(e));
}
