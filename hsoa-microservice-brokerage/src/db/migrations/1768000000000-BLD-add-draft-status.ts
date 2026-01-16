import { MigrationInterface, QueryRunner } from 'typeorm';

export class BLDAddDraftStatus1768000000000 implements MigrationInterface {
  name = 'BLDAddDraftStatus1768000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "brokerage"."brokerage_transaction_agreements_transaction_agreement_status_enum" ADD VALUE 'DRAFT' BEFORE 'PENDING'`,
    );

    await queryRunner.query(
      `ALTER TYPE "brokerage"."brokerage_transactions_status_enum" ADD VALUE 'DRAFT' BEFORE 'PENDING'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Note: PostgreSQL doesn't support removing enum values directly.
    // To rollback, we'd need to recreate the enum types without DRAFT.
    // For safety, we just update any DRAFT records to PENDING.
    await queryRunner.query(
      `UPDATE "brokerage"."brokerage_transactions" SET "status" = 'PENDING' WHERE "status" = 'DRAFT'`,
    );
    await queryRunner.query(
      `UPDATE "brokerage"."brokerage_transaction_agreements" SET "transaction_agreement_status" = 'PENDING' WHERE "transaction_agreement_status" = 'DRAFT'`,
    );
  }
}