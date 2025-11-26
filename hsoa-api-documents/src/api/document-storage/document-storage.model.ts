import { FileType } from './file-type.enum';
import { StorageProvider } from './storage-provider.enum';

export class DocumentStorageModel {
  id!: string;
  createdBy!: string;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt?: Date;
  deleted!: boolean;
  documentId: string;
  fileName: string;
  fileSize: number;
  fileType: FileType;
  storageProviderCode: StorageProvider;
  fileUrl: string;
  checksum: string;
  versionNumber: number;
  enabled: boolean;
}
