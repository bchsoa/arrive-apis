import { MigrationInterface, QueryRunner } from 'typeorm';

export class DbInit1761681578438 implements MigrationInterface {
  name = 'DbInit1761681578438';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "companies" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP WITH TIME ZONE, "deleted" boolean NOT NULL DEFAULT false, "name" character varying NOT NULL, "address" character varying NOT NULL, "enabled" boolean NOT NULL, "parent_id" uuid, CONSTRAINT "PK_d4bc3e82a314fa9e29f652c2c22" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "companies" ADD CONSTRAINT "fk_companies_parent_id" FOREIGN KEY ("parent_id") REFERENCES "companies"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "companies" DROP CONSTRAINT "fk_companies_parent_id"`,
    );
    await queryRunner.query(`DROP TABLE "companies"`);
  }
}
