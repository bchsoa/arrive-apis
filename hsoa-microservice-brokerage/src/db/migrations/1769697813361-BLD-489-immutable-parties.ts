import { MigrationInterface, QueryRunner } from 'typeorm';

export class BLD489ImmutableParties1769697813361 implements MigrationInterface {
  name = 'BLD489ImmutableParties1769697813361';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "brokerage"."parties" ADD "email" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."parties" ADD "first_name" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."parties" ADD "last_name" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."parties" ADD "address1" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."parties" ADD "address2" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."parties" ADD "city" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."parties" ADD "state" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."parties" ADD "postal_code" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."parties" ADD "phone" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "brokerage"."parties" DROP COLUMN "phone"`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."parties" DROP COLUMN "postal_code"`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."parties" DROP COLUMN "state"`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."parties" DROP COLUMN "city"`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."parties" DROP COLUMN "address2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."parties" DROP COLUMN "address1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."parties" DROP COLUMN "last_name"`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."parties" DROP COLUMN "first_name"`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."parties" DROP COLUMN "email"`,
    );
  }
}
