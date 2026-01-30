import { MigrationInterface, QueryRunner } from 'typeorm';

export class BLD417StorageUri1769530638641 implements MigrationInterface {
  name = 'BLD417StorageUri1769530638641';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // make column nullable so we can backfill based on file_url column
    await queryRunner.query(
      `ALTER TABLE "documents"."document_storage" ADD "file_uri" character varying`,
    );

    // backfill column with uri based on url
    await queryRunner.query(`UPDATE "documents"."document_storage" SET "file_uri" = 's3://' || 
                substring("file_url" from 'https://([^.]+)\\.s3') || 
                '/' ||
                substring("file_url" from '\\.amazonaws\\.com/([^?]+)')`);

    // confirm succeeded
    await queryRunner.query(`
            DO $$
            BEGIN
                IF EXISTS (SELECT 1 FROM "documents"."document_storage" WHERE "file_uri" IS NULL) THEN
                    RAISE EXCEPTION 'Migration failed: Some file_uri values could not be populated';
                END IF;
            END $$;
        `);

    // make column not null
    await queryRunner.query(
      `ALTER TABLE "documents"."document_storage" ALTER COLUMN "file_uri" SET NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "documents"."document_storage" DROP COLUMN "file_uri"`,
    );
  }
}
