import { MigrationInterface, QueryRunner } from 'typeorm';

export class BLDXXXAddAffiliateAddendums1765392087013
  implements MigrationInterface
{
  name = 'BLDXXXAddAffiliateAddendums1765392087013';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TYPE "brokerage"."brokerage_transactions_status_enum" 
      ADD VALUE IF NOT EXISTS 'COMPLETE'
    `);

    await queryRunner.query(`
      ALTER TABLE "brokerage"."brokerage_transactions" 
      ADD COLUMN "mortgage_addendum" jsonb,
      ADD COLUMN "title_addendum" jsonb,
      ADD COLUMN "insurance_addendum" jsonb
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_transaction_mortgage_addendum" 
      ON "brokerage"."brokerage_transactions" USING GIN ("mortgage_addendum")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_transaction_title_addendum" 
      ON "brokerage"."brokerage_transactions" USING GIN ("title_addendum")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_transaction_insurance_addendum" 
      ON "brokerage"."brokerage_transactions" USING GIN ("insurance_addendum")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX "brokerage"."IDX_transaction_insurance_addendum"
    `);

    await queryRunner.query(`
      DROP INDEX "brokerage"."IDX_transaction_title_addendum"
    `);

    await queryRunner.query(`
      DROP INDEX "brokerage"."IDX_transaction_mortgage_addendum"
    `);

    await queryRunner.query(`
      ALTER TABLE "brokerage"."brokerage_transactions" 
      DROP COLUMN "insurance_addendum",
      DROP COLUMN "title_addendum",
      DROP COLUMN "mortgage_addendum"
    `);
  }
}
