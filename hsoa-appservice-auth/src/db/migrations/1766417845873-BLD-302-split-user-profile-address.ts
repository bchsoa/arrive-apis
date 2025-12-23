import { MigrationInterface, QueryRunner } from 'typeorm';

export class BLD302SplitUserProfileAddress1766417845873
  implements MigrationInterface
{
  name = 'BLD302SplitUserProfileAddress1766417845873';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."user_profiles" ADD "address1" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."user_profiles" ADD "address2" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."user_profiles" ADD "city" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."user_profiles" ADD "state" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."user_profiles" ADD "postal_code" character varying`,
    );

    await queryRunner.query(
      `ALTER TABLE "auth"."user_profiles" DROP COLUMN "address"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."user_profiles" ADD "address" character varying`,
    );

    await queryRunner.query(
      `ALTER TABLE "auth"."user_profiles" DROP COLUMN "postal_code"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."user_profiles" DROP COLUMN "state"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."user_profiles" DROP COLUMN "city"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."user_profiles" DROP COLUMN "address2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."user_profiles" DROP COLUMN "address1"`,
    );
  }
}
