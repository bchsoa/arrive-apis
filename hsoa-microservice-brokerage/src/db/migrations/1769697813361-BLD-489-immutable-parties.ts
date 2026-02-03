import { MigrationInterface, QueryRunner } from 'typeorm';

export class BLD489ImmutableParties1769697813361 implements MigrationInterface {
  name = 'BLD489ImmutableParties1769697813361';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Step 1: Add columns as NULLABLE first
    await queryRunner.query(
      `ALTER TABLE "brokerage"."parties" ADD "email" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."parties" ADD "first_name" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."parties" ADD "last_name" character varying`,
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

    // Step 2: Backfill existing rows with data from auth.users table
    await queryRunner.query(`
      UPDATE "brokerage"."parties" p
      SET
        first_name = u.first_name,
        last_name = u.last_name,
        email = u.email,
        phone = u.phone,
        address1 = up.address1,
        address2 = up.address2,
        city = up.city,
        state = up.state,
        postal_code = up.postal_code
      FROM "auth"."auth_users" u
      LEFT JOIN "auth"."user_profiles" up ON up.user_id = u.id
      WHERE p.user_id = u.id::text
    `);

    // Step 3: Add NOT NULL constraints to required columns
    await queryRunner.query(
      `ALTER TABLE "brokerage"."parties" ALTER COLUMN "first_name" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."parties" ALTER COLUMN "last_name" SET NOT NULL`,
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
