import { MigrationInterface, QueryRunner } from 'typeorm';

export class DbInit1763671878114 implements MigrationInterface {
  name = 'DbInit1763671878114';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "brokerage"."brokerage_transaction_agreements_transaction_agreement_status_enum" AS ENUM('PENDING', 'ACTIVE', 'UNDER_CONTRACT', 'CLOSED', 'CANCELLED', 'EXPIRED')`,
    );
    await queryRunner.query(
      `CREATE TABLE "brokerage_transaction_agreements" ("id" uuid NOT NULL, "created_by" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "deleted" boolean NOT NULL DEFAULT false, "transaction_agreement_status" "brokerage"."brokerage_transaction_agreements_transaction_agreement_status_enum", "start_date" TIMESTAMP WITH TIME ZONE NOT NULL, "end_date" TIMESTAMP WITH TIME ZONE, "data" character varying, "signed_at" TIMESTAMP WITH TIME ZONE, "agent_id" uuid, "transaction_id" uuid, CONSTRAINT "PK_747dfb9fa36177a6d3e0dfdea8b" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "agents" ("id" uuid NOT NULL, "created_by" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "deleted" boolean NOT NULL DEFAULT false, "user_id" character varying NOT NULL, CONSTRAINT "PK_9c653f28ae19c5884d5baf6a1d9" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "brokerage"."parties_party_type_enum" AS ENUM('BUYER', 'SELLER', 'BUYER_AGENT', 'SELLER_AGENT', 'BROKER', 'ATTORNEY', 'TITLE_COMPANY', 'LENDER')`,
    );
    await queryRunner.query(
      `CREATE TABLE "parties" ("id" uuid NOT NULL, "created_by" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "deleted" boolean NOT NULL DEFAULT false, "user_id" character varying NOT NULL, "party_type" "brokerage"."parties_party_type_enum", "verified" boolean NOT NULL, "enabled" boolean NOT NULL, "brokerage_transaction_id" uuid, CONSTRAINT "PK_da698299dca60d55f0050dde935" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "brokerage_transaction_documents" ("id" uuid NOT NULL, "created_by" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "deleted" boolean NOT NULL DEFAULT false, "document_id" character varying NOT NULL, "document_name" character varying NOT NULL, "document_type_id" character varying NOT NULL, "transaction_id" uuid, CONSTRAINT "PK_157be065cfa59b465344d91abe2" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "brokerage"."brokerage_transactions_financing_type_enum" AS ENUM('CASH', 'CONVENTIONAL', 'FHA', 'VA', 'USDA')`,
    );
    await queryRunner.query(
      `CREATE TYPE "brokerage"."brokerage_transactions_property_type_enum" AS ENUM('RESIDENTIAL', 'COMMERCIAL', 'LAND', 'MULTI_FAMILY')`,
    );
    await queryRunner.query(
      `CREATE TYPE "brokerage"."brokerage_transactions_source_system_enum" AS ENUM('ARRIVE')`,
    );
    await queryRunner.query(
      `CREATE TYPE "brokerage"."brokerage_transactions_transaction_type_enum" AS ENUM('SALE', 'LEASE', 'BUYER_REPRESENTATION', 'SELLER_REPRESENTATION', 'DUAL_AGENCY')`,
    );
    await queryRunner.query(
      `CREATE TYPE "brokerage"."brokerage_transactions_status_enum" AS ENUM('PENDING', 'ACTIVE', 'UNDER_CONTRACT', 'CLOSED', 'CANCELLED', 'EXPIRED')`,
    );
    await queryRunner.query(
      `CREATE TABLE "brokerage_transactions" ("id" uuid NOT NULL, "created_by" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "deleted" boolean NOT NULL DEFAULT false, "title" character varying, "photo" character varying, "street_direction_prefix" character varying, "street_name" character varying, "street_suffix" character varying, "unit_number" character varying, "city" character varying, "state" character varying, "postal_code" character varying, "review_date" TIMESTAMP WITH TIME ZONE, "is_under_contract" boolean NOT NULL DEFAULT false, "contract_date" TIMESTAMP WITH TIME ZONE, "closed_date" TIMESTAMP WITH TIME ZONE, "closed_reason" character varying, "financing_type" "brokerage"."brokerage_transactions_financing_type_enum", "property_type" "brokerage"."brokerage_transactions_property_type_enum", "source_system" "brokerage"."brokerage_transactions_source_system_enum" NOT NULL, "transaction_type" "brokerage"."brokerage_transactions_transaction_type_enum", "status" "brokerage"."brokerage_transactions_status_enum", "is_active" boolean NOT NULL DEFAULT true, "buyer_agent_id" uuid, "seller_agent_id" uuid, CONSTRAINT "PK_e320287c0307f451db35004f42c" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "companies" ("id" uuid NOT NULL, "created_by" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "deleted" boolean NOT NULL DEFAULT false, "name" character varying NOT NULL, "address" character varying NOT NULL, "enabled" boolean NOT NULL, "parent_id" uuid, CONSTRAINT "PK_d4bc3e82a314fa9e29f652c2c22" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE TABLE "agent_licenses"
                                 (
                                   "id"             uuid                     NOT NULL,
                                   "created_by"     character varying        NOT NULL,
                                   "created_at"     TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                                   "updated_at"     TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                                   "deleted_at"     TIMESTAMP WITH TIME ZONE,
                                   "deleted"        boolean                  NOT NULL DEFAULT false,
                                   "license_number" character varying        NOT NULL,
                                   "license_state"  character varying        NOT NULL,
                                   "buyer_agent_id" uuid,
                                   CONSTRAINT "REL_2a20a03d17d08777086cae8e78" UNIQUE ("buyer_agent_id"),
                                   CONSTRAINT "PK_d809aa1c123b90a0b629362ccac" PRIMARY KEY ("id")
                                 )`);
    await queryRunner.query(
      `ALTER TABLE "brokerage_transaction_agreements" ADD CONSTRAINT "FK_6291a7a0c4870757844c6deef3d" FOREIGN KEY ("agent_id") REFERENCES "agents"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage_transaction_agreements" ADD CONSTRAINT "fk_transaction_agreements_transaction_id" FOREIGN KEY ("transaction_id") REFERENCES "brokerage_transactions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "parties" ADD CONSTRAINT "brokerage_transactions_party_fk" FOREIGN KEY ("brokerage_transaction_id") REFERENCES "brokerage_transactions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage_transaction_documents" ADD CONSTRAINT "fk_transaction_documents_transaction_id" FOREIGN KEY ("transaction_id") REFERENCES "brokerage_transactions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage_transactions" ADD CONSTRAINT "fk_agents_buyer_agent_id" FOREIGN KEY ("buyer_agent_id") REFERENCES "agents"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage_transactions" ADD CONSTRAINT "fk_agents_seller_agent_id" FOREIGN KEY ("seller_agent_id") REFERENCES "agents"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "companies" ADD CONSTRAINT "fk_companies_parent_id" FOREIGN KEY ("parent_id") REFERENCES "companies"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "agent_licenses" ADD CONSTRAINT "fk_agent_licenses_buyer_agent_id" FOREIGN KEY ("buyer_agent_id") REFERENCES "agents"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agent_licenses" DROP CONSTRAINT "fk_agent_licenses_buyer_agent_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "companies" DROP CONSTRAINT "fk_companies_parent_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage_transactions" DROP CONSTRAINT "fk_agents_seller_agent_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage_transactions" DROP CONSTRAINT "fk_agents_buyer_agent_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage_transaction_documents" DROP CONSTRAINT "fk_transaction_documents_transaction_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "parties" DROP CONSTRAINT "brokerage_transactions_party_fk"`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage_transaction_agreements" DROP CONSTRAINT "fk_transaction_agreements_transaction_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage_transaction_agreements" DROP CONSTRAINT "FK_6291a7a0c4870757844c6deef3d"`,
    );
    await queryRunner.query(`DROP TABLE "agent_licenses"`);
    await queryRunner.query(`DROP TABLE "companies"`);
    await queryRunner.query(`DROP TABLE "brokerage_transactions"`);
    await queryRunner.query(
      `DROP TYPE "brokerage"."brokerage_transactions_status_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE "brokerage"."brokerage_transactions_transaction_type_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE "brokerage"."brokerage_transactions_source_system_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE "brokerage"."brokerage_transactions_property_type_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE "brokerage"."brokerage_transactions_financing_type_enum"`,
    );
    await queryRunner.query(`DROP TABLE "brokerage_transaction_documents"`);
    await queryRunner.query(`DROP TABLE "parties"`);
    await queryRunner.query(`DROP TYPE "brokerage"."parties_party_type_enum"`);
    await queryRunner.query(`DROP TABLE "agents"`);
    await queryRunner.query(`DROP TABLE "brokerage_transaction_agreements"`);
    await queryRunner.query(
      `DROP TYPE "brokerage"."brokerage_transaction_agreements_transaction_agreement_status_enum"`,
    );
  }
}
