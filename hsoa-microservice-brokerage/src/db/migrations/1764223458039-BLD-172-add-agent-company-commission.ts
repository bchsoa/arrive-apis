import { MigrationInterface, QueryRunner } from 'typeorm';

export class BLD172AddAgentCompanyCommission1764223458039
  implements MigrationInterface
{
  name = 'BLD172AddAgentCompanyCommission1764223458039';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "brokerage"."agents" ADD "commission_percentage" numeric(5,2)`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."agents" ADD "company_id" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."agents" ADD CONSTRAINT "fk_agents_company_id" FOREIGN KEY ("company_id") REFERENCES "brokerage"."companies"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "brokerage"."agents" DROP CONSTRAINT "fk_agents_company_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."agents" DROP COLUMN "company_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."agents" DROP COLUMN "commission_percentage"`,
    );
  }
}
