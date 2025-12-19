import { MigrationInterface, QueryRunner } from "typeorm";

export class BLD3071766158376820 implements MigrationInterface {
    name = 'BLD3071766158376820'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "documents"."document_signers" ALTER COLUMN "signed_at" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "documents"."documents" DROP COLUMN "doc_data_json"`);
        await queryRunner.query(`ALTER TABLE "documents"."documents" ADD "doc_data_json" json`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "documents"."documents" DROP COLUMN "doc_data_json"`);
        await queryRunner.query(`ALTER TABLE "documents"."documents" ADD "doc_data_json" jsonb`);
        await queryRunner.query(`ALTER TABLE "documents"."document_signers" ALTER COLUMN "signed_at" SET NOT NULL`);
    }

}
