import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddEnvelopeIdToTransactions1765101161666
  implements MigrationInterface
{
  name = 'AddEnvelopeIdToTransactions1765101161666';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "brokerage"."brokerage_transactions" ADD "envelope_id" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "brokerage"."brokerage_transactions" DROP COLUMN "envelope_id"`,
    );
  }
}
