import { MigrationInterface, QueryRunner } from "typeorm";

export class DbInit1764951062519 implements MigrationInterface {
    name = 'DbInit1764951062519'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "documents"."documents" DROP COLUMN "document_type_code"`);
        await queryRunner.query(`ALTER TABLE "documents"."documents" DROP COLUMN "document_template_code"`);
        await queryRunner.query(`ALTER TABLE "documents"."documents" ADD "document_type_id" uuid`);
        await queryRunner.query(`ALTER TABLE "documents"."documents" ADD "document_template_id" uuid`);
        await queryRunner.query(`ALTER TABLE "documents"."document_signers" DROP COLUMN "signer_role"`);
        await queryRunner.query(`CREATE TYPE "documents"."document_signers_signer_role_enum" AS ENUM('BUYER', 'COBUYER', 'SELLER', 'BUYER_AGENT', 'SELLER_AGENT', 'BROKER', 'ATTORNEY', 'TITLE_COMPANY', 'LENDER')`);
        await queryRunner.query(`ALTER TABLE "documents"."document_signers" ADD "signer_role" "documents"."document_signers_signer_role_enum" NOT NULL`);
        await queryRunner.query(`ALTER TABLE "documents"."document_storage" DROP COLUMN "storage_provider_code"`);
        await queryRunner.query(`CREATE TYPE "documents"."document_storage_storage_provider_code_enum" AS ENUM('AWS_S3', 'AZURE_BLOB', 'GOOGLE_CLOUD_STORAGE')`);
        await queryRunner.query(`ALTER TABLE "documents"."document_storage" ADD "storage_provider_code" "documents"."document_storage_storage_provider_code_enum" NOT NULL`);
        await queryRunner.query(`ALTER TABLE "documents"."document_types" DROP COLUMN "business_type"`);
        await queryRunner.query(`CREATE TYPE "documents"."document_types_business_type_enum" AS ENUM('BROKERAGE', 'INSURANCE', 'MORTGAGE', 'TITLE')`);
        await queryRunner.query(`ALTER TABLE "documents"."document_types" ADD "business_type" "documents"."document_types_business_type_enum" NOT NULL`);
        await queryRunner.query(`ALTER TABLE "documents"."document_templates" DROP COLUMN "document_type_code"`);
        await queryRunner.query(`CREATE TYPE "documents"."document_templates_document_type_code_enum" AS ENUM('BUYER_AGENCY_AGREEMENT', 'LISTING_AGREEMENT', 'PURCHASE_AGREEMENT', 'COUNTER_OFFER', 'ADDENDUM', 'DISCLOSURE', 'INSPECTION_REPORT', 'TITLE_COMMITMENT', 'LOAN_DOCUMENT', 'CLOSING_STATEMENT', 'AFFILIATED_BUSINESS_ARRANGEMENT_DISCLOSURE', 'TELEPHONE_CONSUMER_PROTECTION_ACT_DISCLOSURE')`);
        await queryRunner.query(`ALTER TABLE "documents"."document_templates" ADD "document_type_code" "documents"."document_templates_document_type_code_enum" NOT NULL`);
        await queryRunner.query(`ALTER TABLE "documents"."document_templates" DROP COLUMN "template_provider_code"`);
        await queryRunner.query(`CREATE TYPE "documents"."document_templates_template_provider_code_enum" AS ENUM('DOCUSIGN')`);
        await queryRunner.query(`ALTER TABLE "documents"."document_templates" ADD "template_provider_code" "documents"."document_templates_template_provider_code_enum" NOT NULL`);
        await queryRunner.query(`ALTER TABLE "documents"."documents" DROP COLUMN "business_type"`);
        await queryRunner.query(`CREATE TYPE "documents"."documents_business_type_enum" AS ENUM('BROKERAGE', 'INSURANCE', 'MORTGAGE', 'TITLE')`);
        await queryRunner.query(`ALTER TABLE "documents"."documents" ADD "business_type" "documents"."documents_business_type_enum" NOT NULL`);
        await queryRunner.query(`ALTER TABLE "documents"."esign_documents" DROP COLUMN "esign_provider_code"`);
        await queryRunner.query(`CREATE TYPE "documents"."esign_documents_esign_provider_code_enum" AS ENUM('DOCUSIGN')`);
        await queryRunner.query(`ALTER TABLE "documents"."esign_documents" ADD "esign_provider_code" "documents"."esign_documents_esign_provider_code_enum" NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "documents"."esign_documents" DROP COLUMN "esign_provider_code"`);
        await queryRunner.query(`DROP TYPE "documents"."esign_documents_esign_provider_code_enum"`);
        await queryRunner.query(`ALTER TABLE "documents"."esign_documents" ADD "esign_provider_code" character varying NOT NULL`);
        await queryRunner.query(`ALTER TABLE "documents"."documents" DROP COLUMN "business_type"`);
        await queryRunner.query(`DROP TYPE "documents"."documents_business_type_enum"`);
        await queryRunner.query(`ALTER TABLE "documents"."documents" ADD "business_type" character varying NOT NULL`);
        await queryRunner.query(`ALTER TABLE "documents"."document_templates" DROP COLUMN "template_provider_code"`);
        await queryRunner.query(`DROP TYPE "documents"."document_templates_template_provider_code_enum"`);
        await queryRunner.query(`ALTER TABLE "documents"."document_templates" ADD "template_provider_code" character varying NOT NULL`);
        await queryRunner.query(`ALTER TABLE "documents"."document_templates" DROP COLUMN "document_type_code"`);
        await queryRunner.query(`DROP TYPE "documents"."document_templates_document_type_code_enum"`);
        await queryRunner.query(`ALTER TABLE "documents"."document_templates" ADD "document_type_code" character varying NOT NULL`);
        await queryRunner.query(`ALTER TABLE "documents"."document_types" DROP COLUMN "business_type"`);
        await queryRunner.query(`DROP TYPE "documents"."document_types_business_type_enum"`);
        await queryRunner.query(`ALTER TABLE "documents"."document_types" ADD "business_type" character varying NOT NULL`);
        await queryRunner.query(`ALTER TABLE "documents"."document_storage" DROP COLUMN "storage_provider_code"`);
        await queryRunner.query(`DROP TYPE "documents"."document_storage_storage_provider_code_enum"`);
        await queryRunner.query(`ALTER TABLE "documents"."document_storage" ADD "storage_provider_code" character varying NOT NULL`);
        await queryRunner.query(`ALTER TABLE "documents"."document_signers" DROP COLUMN "signer_role"`);
        await queryRunner.query(`DROP TYPE "documents"."document_signers_signer_role_enum"`);
        await queryRunner.query(`ALTER TABLE "documents"."document_signers" ADD "signer_role" character varying NOT NULL`);
        await queryRunner.query(`ALTER TABLE "documents"."documents" DROP COLUMN "document_template_id"`);
        await queryRunner.query(`ALTER TABLE "documents"."documents" DROP COLUMN "document_type_id"`);
        await queryRunner.query(`ALTER TABLE "documents"."documents" ADD "document_template_code" uuid`);
        await queryRunner.query(`ALTER TABLE "documents"."documents" ADD "document_type_code" uuid`);
    }

}
