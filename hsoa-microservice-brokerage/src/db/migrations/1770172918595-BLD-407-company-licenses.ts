import { MigrationInterface, QueryRunner } from 'typeorm';

export class BLD407CompanyLicenses1770172918595 implements MigrationInterface {
  name = 'BLD407CompanyLicenses1770172918595';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "brokerage"."company_licenses" ("id" uuid NOT NULL, "created_by" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "deleted" boolean NOT NULL DEFAULT false, "license_number" character varying NOT NULL, "license_state" character varying(30) NOT NULL, "license_name" character varying(50), "license_description" text, "active" boolean NOT NULL DEFAULT true, "deactivated_at" TIMESTAMP WITH TIME ZONE, "deactivated_by" uuid, "company_id" uuid, CONSTRAINT "PK_3d69ede07da7e6f2e3d33591d4a" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "unique_active_license_per_company_state" ON "brokerage"."company_licenses" ("company_id", "license_state") WHERE active = true`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."companies" ADD "reliance_company_id" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."companies" ADD "roster_company_id" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."agent_licenses" ADD "license_name" character varying(50)`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."agent_licenses" ADD "license_description" text`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."company_licenses" ADD CONSTRAINT "companies_company_licenses_fk" FOREIGN KEY ("company_id") REFERENCES "brokerage"."companies"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "brokerage"."company_licenses" DROP CONSTRAINT "companies_company_licenses_fk"`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."agent_licenses" DROP COLUMN "license_description"`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."agent_licenses" DROP COLUMN "license_name"`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."companies" DROP COLUMN "reliance_company_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."companies" DROP COLUMN "roster_company_id"`,
    );
    await queryRunner.query(
      `DROP INDEX "brokerage"."unique_active_license_per_company_state"`,
    );
    await queryRunner.query(`DROP TABLE "brokerage"."company_licenses"`);
  }
}
