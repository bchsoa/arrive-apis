import { MigrationInterface, QueryRunner } from "typeorm";

<<<<<<<< HEAD:hsoa-microservice-consumer/src/db/migrations/1763719417867-db-init.ts
export class DbInit1763719417867 implements MigrationInterface {
    name = 'DbInit1763719417867'
========
export class DbInit1763751988755 implements MigrationInterface {
    name = 'DbInit1763751988755'
>>>>>>>> develop:hsoa-microservice-consumer/src/db/migrations/1763751988755-db-init.ts

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "consumer"."client_transactions" ("id" uuid NOT NULL, "created_by" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "deleted" boolean NOT NULL DEFAULT false, "global_transaction_id" character varying NOT NULL, "client_id" uuid, CONSTRAINT "PK_affbc9a9a22aa18f40b1bf7a9b3" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "consumer"."clients" ("id" uuid NOT NULL, "created_by" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "deleted" boolean NOT NULL DEFAULT false, "user_id" uuid NOT NULL, CONSTRAINT "PK_f1ab7cf3a5714dbc6bb4e1c28a4" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "consumer"."client_transactions" ADD CONSTRAINT "fk_client_transactions_client_id" FOREIGN KEY ("client_id") REFERENCES "consumer"."clients"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "consumer"."client_transactions" DROP CONSTRAINT "fk_client_transactions_client_id"`);
        await queryRunner.query(`DROP TABLE "consumer"."clients"`);
        await queryRunner.query(`DROP TABLE "consumer"."client_transactions"`);
    }

}
