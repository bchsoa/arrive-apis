import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

export class BLD327CreateCommunicationConsents1769152000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'communication_consents',
        schema: 'auth',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
          },
          {
            name: 'user_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'email',
            type: 'varchar',
            isNullable: true,
          },
          {
            name: 'phone',
            type: 'varchar',
            isNullable: false,
          },
          {
            name: 'tcpa_consent_given',
            type: 'boolean',
            default: false,
          },
          {
            name: 'created_at',
            type: 'timestamp with time zone',
            default: 'now()',
          },
          {
            name: 'updated_at',
            type: 'timestamp with time zone',
            default: 'now()',
          },
          {
            name: 'created_by',
            type: 'varchar',
            default: "'system'",
          },
          {
            name: 'updated_by',
            type: 'varchar',
            default: "'system'",
          },
          {
            name: 'deleted_at',
            type: 'timestamp with time zone',
            isNullable: true,
          },
          {
            name: 'deleted',
            type: 'boolean',
            default: false,
          },
        ],
      }),
      true,
    );

    // Add FK constraint to auth_users
    await queryRunner.query(
      `ALTER TABLE "auth"."communication_consents" ADD CONSTRAINT "fk_communication_consents_user_id" FOREIGN KEY ("user_id") REFERENCES "auth"."auth_users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );

    // Create unique index on user_id
    await queryRunner.createIndex(
      'communication_consents',
      new TableIndex({
        name: 'idx_communication_consents_user_id',
        columnNames: ['user_id'],
        isUnique: true,
      }),
    );

    // Create index on email for lookups
    await queryRunner.createIndex(
      'communication_consents',
      new TableIndex({
        name: 'idx_communication_consents_email',
        columnNames: ['email'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."communication_consents" DROP CONSTRAINT "fk_communication_consents_user_id"`,
    );
    await queryRunner.dropTable('auth.communication_consents', true);
  }
}
