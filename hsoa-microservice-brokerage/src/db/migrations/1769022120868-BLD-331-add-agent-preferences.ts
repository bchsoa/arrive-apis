import { MigrationInterface, QueryRunner } from 'typeorm';

export class BLD331AddAgentPreferences1769022120868
  implements MigrationInterface
{
  name = 'BLD331AddAgentPreferences1769022120868';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "brokerage"."agent_preferences_communication_preference_enum" AS ENUM('AGENT', 'BUYER')`,
    );
    await queryRunner.query(
      `CREATE TABLE "brokerage"."agent_preferences" (
        "id" uuid NOT NULL,
        "created_by" character varying NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP WITH TIME ZONE,
        "deleted" boolean NOT NULL DEFAULT false,
        "communication_preference" "brokerage"."agent_preferences_communication_preference_enum",
        "commission_percentage" numeric(5,2),
        "flat_fee_commission" numeric(10,2),
        "agent_id" uuid,
        CONSTRAINT "REL_agent_preferences_agent_id" UNIQUE ("agent_id"),
        CONSTRAINT "PK_agent_preferences_id" PRIMARY KEY ("id")
      )`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."agent_preferences" ADD CONSTRAINT "fk_agent_preferences_agent_id" FOREIGN KEY ("agent_id") REFERENCES "brokerage"."agents"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `INSERT INTO "brokerage"."agent_preferences" (
        "id",
        "created_by",
        "created_at",
        "updated_at",
        "deleted",
        "commission_percentage",
        "agent_id"
      )
      SELECT
        agents."id",
        'system',
        now(),
        now(),
        false,
        agents."commission_percentage",
        agents."id"
      FROM "brokerage"."agents" agents
      WHERE agents."commission_percentage" IS NOT NULL
        AND NOT EXISTS (
          SELECT 1
          FROM "brokerage"."agent_preferences" preferences
          WHERE preferences."agent_id" = agents."id"
        )`,
    );
    await queryRunner.query(
      `UPDATE "brokerage"."agent_preferences" preferences
      SET "commission_percentage" = agents."commission_percentage"
      FROM "brokerage"."agents" agents
      WHERE preferences."agent_id" = agents."id"
        AND preferences."commission_percentage" IS NULL
        AND agents."commission_percentage" IS NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."agents" DROP COLUMN "commission_percentage"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "brokerage"."agents" ADD "commission_percentage" numeric(5,2)`,
    );
    await queryRunner.query(
      `UPDATE "brokerage"."agents" agents
      SET "commission_percentage" = preferences."commission_percentage"
      FROM "brokerage"."agent_preferences" preferences
      WHERE preferences."agent_id" = agents."id"
        AND preferences."commission_percentage" IS NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "brokerage"."agent_preferences" DROP CONSTRAINT "fk_agent_preferences_agent_id"`,
    );
    await queryRunner.query(
      `DROP TABLE "brokerage"."agent_preferences"`,
    );
    await queryRunner.query(
      `DROP TYPE "brokerage"."agent_preferences_communication_preference_enum"`,
    );
  }
}
