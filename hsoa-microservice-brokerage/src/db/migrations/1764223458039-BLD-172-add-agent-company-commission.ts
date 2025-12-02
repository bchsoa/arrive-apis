import { MigrationInterface, QueryRunner } from 'typeorm';

export class BLD172AddAgentCompanyCommission1764223458039
  implements MigrationInterface
{
  name = 'BLD172AddAgentCompanyCommission1764223458039';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agents" ADD "commission_percentage" numeric(5,2)`,
    );
    await queryRunner.query(`ALTER TABLE "agents" ADD "company_id" uuid`);
    await queryRunner.query(
      `ALTER TYPE "brokerage"."brokerage_transaction_agreements_transaction_agreement_status_e" RENAME TO "brokerage_transaction_agreements_transaction_agreement_status_e_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "brokerage"."brokerage_transaction_agreements_transaction_agreement_status_enum" AS ENUM('PENDING', 'ACTIVE', 'UNDER_CONTRACT', 'CLOSED', 'CANCELLED', 'EXPIRED')`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage_transaction_agreements" ALTER COLUMN "transaction_agreement_status" TYPE "brokerage"."brokerage_transaction_agreements_transaction_agreement_status_enum" USING "transaction_agreement_status"::"text"::"brokerage"."brokerage_transaction_agreements_transaction_agreement_status_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE "brokerage"."brokerage_transaction_agreements_transaction_agreement_status_e_old"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agents" ADD CONSTRAINT "fk_agents_company_id" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agents" DROP CONSTRAINT "fk_agents_company_id"`,
    );
    await queryRunner.query(
      `CREATE TYPE "brokerage"."brokerage_transaction_agreements_transaction_agreement_status_e_old" AS ENUM('PENDING', 'ACTIVE', 'UNDER_CONTRACT', 'CLOSED', 'CANCELLED', 'EXPIRED')`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage_transaction_agreements" ALTER COLUMN "transaction_agreement_status" TYPE "brokerage"."brokerage_transaction_agreements_transaction_agreement_status_e_old" USING "transaction_agreement_status"::"text"::"brokerage"."brokerage_transaction_agreements_transaction_agreement_status_e_old"`,
    );
    await queryRunner.query(
      `DROP TYPE "brokerage"."brokerage_transaction_agreements_transaction_agreement_status_enum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "brokerage"."brokerage_transaction_agreements_transaction_agreement_status_e_old" RENAME TO "brokerage_transaction_agreements_transaction_agreement_status_e"`,
    );
    await queryRunner.query(`ALTER TABLE "agents" DROP COLUMN "company_id"`);
    await queryRunner.query(
      `ALTER TABLE "agents" DROP COLUMN "commission_percentage"`,
    );
  }
}
