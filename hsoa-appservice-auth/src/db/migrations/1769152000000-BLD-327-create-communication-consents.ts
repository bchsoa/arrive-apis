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
            default: 'gen_random_uuid()',
          },
          {
            name: 'user_id',
            type: 'uuid',
            isNullable: true,
          },
          {
            name: 'email',
            type: 'varchar',
            isNullable: true,
          },
          {
            name: 'phone',
            type: 'varchar',
            isNullable: true,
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

    // Note: No FK constraint on user_id to allow consent for users without auth accounts
    // (e.g., agents/buyers who haven't created accounts yet)

    // Create unique index on user_id (when not null)
    await queryRunner.createIndex(
      'communication_consents',
      new TableIndex({
        name: 'idx_communication_consents_user_id',
        columnNames: ['user_id'],
        isUnique: true,
        where: 'user_id IS NOT NULL',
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
    await queryRunner.dropTable('auth.communication_consents', true);
  }
}
