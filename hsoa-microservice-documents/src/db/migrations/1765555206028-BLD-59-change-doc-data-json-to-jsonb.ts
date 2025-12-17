import { MigrationInterface, QueryRunner } from "typeorm";

export class ChangeDocDataJsonToJsonb1765555206028 implements MigrationInterface {
    name = 'ChangeDocDataJsonToJsonb1765555206028'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Convert existing text column to jsonb, preserving data
        await queryRunner.query(`
            ALTER TABLE "documents"."documents"
            ALTER COLUMN "doc_data_json"
            TYPE jsonb
            USING CASE
                WHEN "doc_data_json" IS NULL THEN NULL
                WHEN "doc_data_json" = '' THEN NULL
                ELSE "doc_data_json"::jsonb
            END
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Convert jsonb back to text
        await queryRunner.query(`
            ALTER TABLE "documents"."documents"
            ALTER COLUMN "doc_data_json"
            TYPE character varying
            USING CASE
                WHEN "doc_data_json" IS NULL THEN NULL
                ELSE "doc_data_json"::text
            END
        `);
    }

}
