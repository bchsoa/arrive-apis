import { MigrationInterface, QueryRunner } from 'typeorm';

export class BLD302SplitCompanyAddress1766417845873 implements MigrationInterface {
  name = 'BLD302SplitCompanyAddress1766417845873';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "brokerage"."companies" ADD "address1" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."companies" ADD "address2" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."companies" ADD "city" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."companies" ADD "state" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."companies" ADD "postal_code" character varying`,
    );

    await queryRunner.query(
      `ALTER TABLE "brokerage"."companies" DROP COLUMN "address"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "brokerage"."companies" ADD "address" character varying`,
    );

    await queryRunner.query(
      `ALTER TABLE "brokerage"."companies" DROP COLUMN "postal_code"`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."companies" DROP COLUMN "state"`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."companies" DROP COLUMN "city"`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."companies" DROP COLUMN "address2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."companies" DROP COLUMN "address1"`,
    );
  }
}
