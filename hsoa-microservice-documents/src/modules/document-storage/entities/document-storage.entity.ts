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

  @Column()
  fileName: string;

  @Column()
  fileSize: number;

  @Column()
  fileType: string;

  @Column({
    type: 'enum',
    enum: StorageProvider,
  })
  storageProviderCode: StorageProvider;

  @Column()
  fileUri: string;

  @Column()
  fileUrl: string;

  @Column()
  checksum: string;

  @Column()
  versionNumber: number;

  @Column({ default: true })
  enabled: boolean;
}
