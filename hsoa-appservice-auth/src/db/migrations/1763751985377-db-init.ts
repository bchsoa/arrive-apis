import { MigrationInterface, QueryRunner } from "typeorm";

<<<<<<<< HEAD:hsoa-appservice-auth/src/db/migrations/1763719414553-db-init.ts
export class DbInit1763719414553 implements MigrationInterface {
    name = 'DbInit1763719414553'
========
export class DbInit1763751985377 implements MigrationInterface {
    name = 'DbInit1763751985377'
>>>>>>>> develop:hsoa-appservice-auth/src/db/migrations/1763751985377-db-init.ts

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "auth"."user_profiles" ("id" uuid NOT NULL, "created_by" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "deleted" boolean NOT NULL DEFAULT false, "address" character varying NOT NULL, "preferred_username" character varying, "gender" character varying, "birthday" date, "website" character varying, "locale" character varying, "profile" character varying, "picture" character varying, "user_id" uuid, CONSTRAINT "REL_6ca9503d77ae39b4b5a6cc3ba8" UNIQUE ("user_id"), CONSTRAINT "PK_1ec6662219f4605723f1e41b6cb" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "auth"."auth_users" ("id" uuid NOT NULL, "created_by" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "deleted" boolean NOT NULL DEFAULT false, "provider" character varying NOT NULL, "username" character varying NOT NULL, "password" character varying NOT NULL, "first_name" character varying NOT NULL, "middle_name" character varying, "last_name" character varying NOT NULL, "display_name" character varying, "email" character varying NOT NULL, "phone" character varying NOT NULL, "source_system" character varying NOT NULL, "verified" boolean NOT NULL DEFAULT false, "enabled" boolean NOT NULL DEFAULT true, CONSTRAINT "UQ_8852f85982c3947febf76e36810" UNIQUE ("username"), CONSTRAINT "UQ_13d8b49e55a8b06bee6bbc828fb" UNIQUE ("email"), CONSTRAINT "PK_c88cc8077366b470dafc2917366" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "auth"."user_profiles" ADD CONSTRAINT "fk_user_profiles_user_id" FOREIGN KEY ("user_id") REFERENCES "auth"."auth_users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "auth"."user_profiles" DROP CONSTRAINT "fk_user_profiles_user_id"`);
        await queryRunner.query(`DROP TABLE "auth"."auth_users"`);
        await queryRunner.query(`DROP TABLE "auth"."user_profiles"`);
    }

}
