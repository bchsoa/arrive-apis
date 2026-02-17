import { IsInt, IsString, Max, Min } from 'class-validator';
import { ConfigSchema, EnvVar } from './config-schema';
import { IsBoolean } from '@hsoa/hsoa-library-commons';

export class DatabaseConfig extends ConfigSchema {
  @IsString()
  @EnvVar('DATABASE_HOST', 'localhost')
  host: string;

  @IsInt()
  @Min(1)
  @Max(65535)
  @EnvVar('DATABASE_PORT', 5432)
  port: number;

  @IsString()
  @EnvVar('DATABASE_NAME', 'hsoa_db')
  name: string;

  @IsString()
  @EnvVar('DATABASE_SCHEMA')
  schema: string;

  @IsString()
  @EnvVar('DATABASE_USER', 'admin')
  user: string;

  @IsString()
  @EnvVar('DATABASE_PASSWORD', 'admin')
  password: string;

  @IsBoolean()
  @EnvVar('DATABASE_SSL', false)
  ssl: boolean;

  @IsBoolean()
  @EnvVar('DATABASE_SYNCHRONIZE', false)
  synchronize: boolean;

  @IsBoolean()
  @EnvVar('DATABASE_LOGGING', false)
  logging: boolean;
}
