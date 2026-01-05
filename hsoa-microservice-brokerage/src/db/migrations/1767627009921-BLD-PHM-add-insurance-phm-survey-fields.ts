import { MigrationInterface, QueryRunner } from "typeorm";

export class BLDPHMAddInsurancePhmSurveyFields1767627009921 implements MigrationInterface {
    name = 'BLDPHMAddInsurancePhmSurveyFields1767627009921'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add insurance_addendum column if it doesn't exist
        await queryRunner.query(`
            DO $$ 
            BEGIN 
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns 
                    WHERE table_schema = 'brokerage' 
                    AND table_name = 'brokerage_transactions' 
                    AND column_name = 'insurance_addendum'
                ) THEN
                    ALTER TABLE "brokerage"."brokerage_transactions" ADD "insurance_addendum" jsonb;
                END IF;
            END $$;
        `);
        
        // Add phm_survey column if it doesn't exist
        await queryRunner.query(`
            DO $$ 
            BEGIN 
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns 
                    WHERE table_schema = 'brokerage' 
                    AND table_name = 'brokerage_transactions' 
                    AND column_name = 'phm_survey'
                ) THEN
                    ALTER TABLE "brokerage"."brokerage_transactions" ADD "phm_survey" jsonb;
                END IF;
            END $$;
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Remove phm_survey column
        await queryRunner.query(`ALTER TABLE "brokerage"."brokerage_transactions" DROP COLUMN IF EXISTS "phm_survey"`);
        
        // Remove insurance_addendum column
        await queryRunner.query(`ALTER TABLE "brokerage"."brokerage_transactions" DROP COLUMN IF EXISTS "insurance_addendum"`);
    }

}
