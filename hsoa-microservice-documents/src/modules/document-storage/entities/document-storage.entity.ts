import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';

@Entity('document-storage')
export class DocumentStorageEntity extends BaseEntity {
  @Column({ name: 'document_id' })
  documentId: string;

  @Column({ name: 'file_name' })
  fileName: string;

  @Column({ name: 'file_path' })
  filePath: string;

  @Column({ name: 'file_size' })
  fileSize: number;

  @Column({ name: 'file_type' })
  fileType: string;

  @Column({ name: 'storage_provider_code' })
  storageProviderCode: string;

  @Column({ name: 'file_url' })
  fileUrl: string;

  @Column({ name: 'checksum' })
  checksum: string;

  @Column({ name: 'version_number' })
  versionNumber: number;

  @Column({ name: 'enabled', default: true })
  enabled: boolean;
}
