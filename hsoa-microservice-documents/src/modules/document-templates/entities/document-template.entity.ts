import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';
import { DocumentEntity } from '../../documents/entities/document.entity';

@Entity('document_templates')
export class DocumentTemplateEntity extends BaseEntity {
  @Column({ name: 'template_code' })
  templateCode: string;

  @Column({ name: 'template_name' })
  templateName: string;

  @Column({ name: 'document_type_code' })
  documentTypeCode: string;

  @Column({ name: 'template_provider_code' })
  templateProviderCode: string;

  @Column({ name: 'template_format' })
  templateFormat: string;

  @Column({ name: 'template_version' })
  templateVersion: number;

  @Column({ name: 'template_url' })
  templateUrl: string;

  @Column({ name: 'content_text', nullable: true })
  contentText?: string;

  @Column({ name: 'variables_json', nullable: true })
  variablesJson?: string;

  @Column({ name: 'enabled', default: true })
  enabled: boolean;

  @OneToMany(() => DocumentEntity, (document) => document.documentTemplateCode)
  documents: DocumentEntity[];
}
