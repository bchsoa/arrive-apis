import { MigrationInterface, QueryRunner } from 'typeorm';

export class BLD3621767930612292 implements MigrationInterface {
  name = 'BLD3621767930612292';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "brokerage"."IDX_transaction_mortgage_addendum"`,
    );
    await queryRunner.query(
      `DROP INDEX "brokerage"."IDX_transaction_title_addendum"`,
    );
    await queryRunner.query(
      `DROP INDEX "brokerage"."IDX_transaction_insurance_addendum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "brokerage"."brokerage_transaction_agreements_transaction_agreement_status_e" RENAME TO "transaction_agreement_status_e_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "brokerage"."brokerage_transaction_agreements_transaction_agreement_status_enum" AS ENUM('PENDING', 'ACTIVE', 'UNDER_CONTRACT', 'CLOSED', 'CANCELLED', 'EXPIRED', 'COMPLETED')`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."brokerage_transaction_agreements" ALTER COLUMN "transaction_agreement_status" TYPE "brokerage"."brokerage_transaction_agreements_transaction_agreement_status_enum" USING "transaction_agreement_status"::"text"::"brokerage"."brokerage_transaction_agreements_transaction_agreement_status_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE "brokerage"."transaction_agreement_status_e_old"`,
    );
    await queryRunner.query(
      `ALTER TYPE "brokerage"."brokerage_transactions_status_enum" RENAME TO "brokerage_transactions_status_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "brokerage"."brokerage_transactions_status_enum" AS ENUM('PENDING', 'ACTIVE', 'UNDER_CONTRACT', 'CLOSED', 'CANCELLED', 'EXPIRED', 'COMPLETED')`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."brokerage_transactions" ALTER COLUMN "status" TYPE "brokerage"."brokerage_transactions_status_enum" USING "status"::"text"::"brokerage"."brokerage_transactions_status_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE "brokerage"."brokerage_transactions_status_enum_old"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "brokerage"."brokerage_transactions_status_enum_old" AS ENUM('PENDING', 'ACTIVE', 'UNDER_CONTRACT', 'CLOSED', 'CANCELLED', 'EXPIRED', 'COMPLETE')`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage_transactions" ALTER COLUMN "status" TYPE "brokerage"."brokerage_transactions_status_enum_old" USING "status"::"text"::"brokerage"."brokerage_transactions_status_enum_old"`,
    );
    await queryRunner.query(
      `DROP TYPE "brokerage"."brokerage_transactions_status_enum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "brokerage"."brokerage_transactions_status_enum_old" RENAME TO "brokerage_transactions_status_enum"`,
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
    await queryRunner.query(
      `CREATE INDEX "IDX_transaction_insurance_addendum" ON "brokerage_transactions" ("insurance_addendum") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_transaction_title_addendum" ON "brokerage_transactions" ("title_addendum") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_transaction_mortgage_addendum" ON "brokerage_transactions" ("mortgage_addendum") `,
    );
  }
}
