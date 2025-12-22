import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * BLD-185: Seed Document Types
 * 
 * Note: The down migration was corrected on 12/18/2025 to use 'BUYER_AGENCY_AGREEMENT'
 * instead of 'BAA'. This fix does not require a new migration since:
 * - The up migration is correct and has already run in production
 * - The down migration has never been run in production
 * - The data in the database is correct
 */
export class BLD185SeedDocumentTypes1764868230217
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO documents.document_types (
        id,
        document_type_code,
        document_type_name,
        document_type_description,
        business_type,
        multiple_allowed,
        client_visible,
        esign_enabled,
        enabled,
        created_by,
        created_at,
        updated_at,
        deleted_at,
        deleted
      ) VALUES (
        gen_random_uuid(),
        'BUYER_AGENCY_AGREEMENT',
        'Buyer Agency Agreement',
        'Agreement between buyer and agent for representation services',
        'BROKERAGE',
        false,
        true,
        true,
        true,
        'SYSTEM',
        NOW(),
        NOW(),
        NULL,
        false
      );
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM documents.document_types
      WHERE document_type_code = 'BUYER_AGENCY_AGREEMENT';
    `);
  }
}
