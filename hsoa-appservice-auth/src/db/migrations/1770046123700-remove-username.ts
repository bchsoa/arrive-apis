import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveUsername1770046123700 implements MigrationInterface {
  name = 'RemoveUsername1770046123700';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."auth_users" DROP COLUMN "username"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."auth_users" ADD "username" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."auth_users" ADD CONSTRAINT "UQ_8852f85982c3947febf76e36810" UNIQUE ("username")`,
    );
  }
}
