import { Column, Entity, OneToMany } from 'typeorm';
import { BaseEntity } from '@hsoa/hsoa-library-commons';
import { DocumentEntity } from '../../documents/entities/document.entity';
import { DocumentTypeCode, ProviderCode } from '@hsoa/hsoa-api-documents';

@Entity('document_templates')
export class DocumentTemplateEntity extends BaseEntity {
  @Column()
  templateCode: string;

  @Column()
  templateName: string;

  @Column({
    type: 'enum',
    enum: DocumentTypeCode,
  })
  documentTypeCode: DocumentTypeCode;

  @Column({
    type: 'enum',
    enum: ProviderCode,
  })
  templateProviderCode: ProviderCode;

  @Column({ nullable: true })
  templateFormat?: string;

  @Column()
  templateVersion: number;

  @Column({ nullable: true })
  templateUrl?: string;

  @Column({ nullable: true })
  contentText?: string;

  @Column({ nullable: true })
  variablesJson?: string;

  @Column({ default: true })
  enabled: boolean;

  @OneToMany(() => DocumentEntity, (document) => document.documentTemplate)
  documents: DocumentEntity[];
}
