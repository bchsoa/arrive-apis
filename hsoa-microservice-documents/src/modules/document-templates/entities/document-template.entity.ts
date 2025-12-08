import { Column, Entity, OneToMany } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';
import { DocumentEntity } from '../../documents/entities/document.entity';
import { DocumentTypeCode, ProviderCode } from '@hsoa/hsoa-api-documents';

@Entity('document_templates')
export class DocumentTemplateEntity extends BaseEntity {
  @Column({ name: 'template_code' })
  templateCode: string;

  @Column({ name: 'template_name' })
  templateName: string;

  @Column({
    type: 'enum',
    enum: DocumentTypeCode,
    name: 'document_type_code',
  })
  documentTypeCode: DocumentTypeCode;

  @Column({
    type: 'enum',
    enum: ProviderCode,
    name: 'template_provider_code',
  })
  templateProviderCode: ProviderCode;

  @Column({ name: 'template_format', nullable: true })
  templateFormat?: string;

  @Column({ name: 'template_version' })
  templateVersion: number;

  @Column({ name: 'template_url', nullable: true })
  templateUrl?: string;

  @Column({ name: 'content_text', nullable: true })
  contentText?: string;

  @Column({ name: 'variables_json', nullable: true })
  variablesJson?: string;

  @Column({ name: 'enabled', default: true })
  enabled: boolean;

  @OneToMany(() => DocumentEntity, (document) => document.documentTemplate)
  documents: DocumentEntity[];
}
