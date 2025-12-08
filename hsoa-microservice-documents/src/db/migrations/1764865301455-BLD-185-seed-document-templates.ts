import { MigrationInterface, QueryRunner } from 'typeorm';

export class BLD185SeedDocumentTemplates1764865301455
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO documents.document_templates (
        id,
        template_code,
        template_name,
        document_type_code,
        template_provider_code,
        template_format,
        template_version,
        template_url,
        content_text,
        variables_json,
        enabled,
        created_by,
        created_at,
        updated_at,
        deleted,
        deleted_at
      ) VALUES (
        gen_random_uuid(),
        '83d7a1a3-5972-40b8-98a1-c4f9acac33dc',
        'Unified Buyer Agency Agreement',
        'BUYER_AGENCY_AGREEMENT',
        'DOCUSIGN',
        NULL,
        1.0,
        NULL,
        NULL,
        NULL,
        true,
        'SYSTEM',
        NOW(),
        NOW(),
        false,
        NULL
      );
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM documents.document_templates
      WHERE template_code = '83d7a1a3-5972-40b8-98a1-c4f9acac33dc';
    `);
  }
}
