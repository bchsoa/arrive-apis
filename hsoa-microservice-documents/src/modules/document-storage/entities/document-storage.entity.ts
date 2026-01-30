import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';
import { DocumentEntity } from '../../documents/entities/document.entity';
import { StorageProvider } from '@hsoa/hsoa-api-documents';

@Entity('document_storage')
export class DocumentStorageEntity extends BaseEntity {
  @ManyToOne(() => DocumentEntity, (document) => document.documentStorages)
  @JoinColumn({
    name: 'document_id',
    foreignKeyConstraintName: 'document_document_storage_fk',
  })
  document: DocumentEntity;

  @Column({ name: 'file_name' })
  fileName: string;

  @Column({ name: 'file_size' })
  fileSize: number;

  @Column({ name: 'file_type' })
  fileType: string;

  @Column({
    type: 'enum',
    enum: StorageProvider,
    name: 'storage_provider_code',
  })
  storageProviderCode: StorageProvider;

  @Column({
    name: 'file_uri',
  })
  fileUri: string;

  @Column({ name: 'file_url' })
  fileUrl: string;

  @Column({ name: 'checksum' })
  checksum: string;

  @Column({ name: 'version_number' })
  versionNumber: number;

  @Column({ name: 'enabled', default: true })
  enabled: boolean;
}
