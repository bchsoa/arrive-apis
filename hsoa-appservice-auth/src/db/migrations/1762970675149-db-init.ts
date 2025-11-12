import { MigrationInterface, QueryRunner } from "typeorm";

export class DbInit1762970675149 implements MigrationInterface {
    name = 'DbInit1762970675149'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "auth"."auth_users" ("id" uuid NOT NULL, "created_by" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "deleted" boolean NOT NULL DEFAULT false, "provider" character varying NOT NULL, "username" character varying NOT NULL, "password" character varying NOT NULL, "first_name" character varying NOT NULL, "middle_name" character varying, "last_name" character varying NOT NULL, "display_name" character varying, "email" character varying NOT NULL, "phone" character varying NOT NULL, "source_system" character varying NOT NULL, "verified" boolean NOT NULL DEFAULT false, "enabled" boolean NOT NULL DEFAULT true, CONSTRAINT "UQ_8852f85982c3947febf76e36810" UNIQUE ("username"), CONSTRAINT "UQ_13d8b49e55a8b06bee6bbc828fb" UNIQUE ("email"), CONSTRAINT "PK_c88cc8077366b470dafc2917366" PRIMARY KEY ("id"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "auth"."auth_users"`);
    }

}
