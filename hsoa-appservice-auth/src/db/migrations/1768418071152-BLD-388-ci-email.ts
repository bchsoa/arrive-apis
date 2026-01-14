import { MigrationInterface, QueryRunner } from 'typeorm';

export class BLD388CiEmail1768418071152 implements MigrationInterface {
  name = 'BLD388CiEmail1768418071152';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS citext;`);
    await queryRunner.query(
      `ALTER TABLE "auth"."auth_users" ALTER COLUMN "email" TYPE citext`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."auth_users" ALTER COLUMN "email" TYPE character varying NOT NULL`,
    );
    await queryRunner.query(`DROP EXTENSION IF EXISTS citext;`);
  }
}
