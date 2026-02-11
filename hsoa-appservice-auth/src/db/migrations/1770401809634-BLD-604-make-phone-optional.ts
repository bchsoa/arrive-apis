import { MigrationInterface, QueryRunner } from 'typeorm';

export class BLD604MakePhoneOptional1770401809634
  implements MigrationInterface
{
  name = 'BLD604MakePhoneOptional1770401809634';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."communication_consents" ALTER COLUMN "phone" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."communication_consents" ALTER COLUMN "phone" SET NOT NULL`,
    );
  }
}
