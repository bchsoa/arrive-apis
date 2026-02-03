import { MigrationInterface, QueryRunner } from "typeorm";

export class BLD440TransmitAgreements1769826510402 implements MigrationInterface {
    name = 'BLD440TransmitAgreements1769826510402'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "brokerage"."offices" ("id" uuid NOT NULL, "created_by" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "deleted" boolean NOT NULL DEFAULT false, "name" character varying NOT NULL, "email" character varying, "tms_email" character varying, "phone" character varying, "address1" character varying NOT NULL, "address2" character varying, "city" character varying NOT NULL, "state" character varying NOT NULL, "postal_code" character varying NOT NULL, "enabled" boolean NOT NULL, "company_id" uuid, CONSTRAINT "PK_1ea41502c6dddcec44ad9fcbbb3" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "brokerage"."agents_offices" ("agent_id" uuid NOT NULL, "office_id" uuid NOT NULL, CONSTRAINT "PK_ae015926e798c467affc722f8d0" PRIMARY KEY ("agent_id", "office_id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_acfa514ad7ffb66741ecf7f9cd" ON "brokerage"."agents_offices" ("agent_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_e6350ec512bfb6ff2d07d8c36f" ON "brokerage"."agents_offices" ("office_id") `);
        await queryRunner.query(`ALTER TABLE "brokerage"."brokerage_transactions" ADD "office_id" uuid`);
        await queryRunner.query(`ALTER TABLE "brokerage"."offices" ADD CONSTRAINT "fk_offices_id" FOREIGN KEY ("company_id") REFERENCES "brokerage"."companies"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "brokerage"."brokerage_transactions" ADD CONSTRAINT "fk_transactions_office_id" FOREIGN KEY ("office_id") REFERENCES "brokerage"."offices"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "brokerage"."agents_offices" ADD CONSTRAINT "FK_acfa514ad7ffb66741ecf7f9cd9" FOREIGN KEY ("agent_id") REFERENCES "brokerage"."agents"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "brokerage"."agents_offices" ADD CONSTRAINT "FK_e6350ec512bfb6ff2d07d8c36f0" FOREIGN KEY ("office_id") REFERENCES "brokerage"."offices"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "brokerage"."agents_offices" DROP CONSTRAINT "FK_e6350ec512bfb6ff2d07d8c36f0"`);
        await queryRunner.query(`ALTER TABLE "brokerage"."agents_offices" DROP CONSTRAINT "FK_acfa514ad7ffb66741ecf7f9cd9"`);
        await queryRunner.query(`ALTER TABLE "brokerage"."brokerage_transactions" DROP CONSTRAINT "fk_transactions_office_id"`);
        await queryRunner.query(`ALTER TABLE "brokerage"."offices" DROP CONSTRAINT "fk_offices_id"`);
        await queryRunner.query(`ALTER TABLE "brokerage"."brokerage_transactions" DROP COLUMN "office_id"`);
        await queryRunner.query(`DROP INDEX "brokerage"."IDX_e6350ec512bfb6ff2d07d8c36f"`);
        await queryRunner.query(`DROP INDEX "brokerage"."IDX_acfa514ad7ffb66741ecf7f9cd"`);
        await queryRunner.query(`DROP TABLE "brokerage"."agents_offices"`);
        await queryRunner.query(`DROP TABLE "brokerage"."offices"`);
    }

}
