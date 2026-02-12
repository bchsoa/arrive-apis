# Microservice Project Templates

Replace `{name}`, `{PascalName}`, `{port}`, and `{debugPort}` throughout.

---

# API Package Files

Directory structure:
```
hsoa-api-{name}/
├── src/
│   ├── index.ts
│   └── {name}-api.module.ts
├── .gitignore
├── .prettierrc
├── eslint.config.mjs
├── nest-cli.json
├── package.json
├── tsconfig.json
└── tsconfig.build.json
```

---

## API: package.json

```json
{
  "name": "@hsoa/hsoa-api-{name}",
  "version": "0.0.1",
  "description": "",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "author": "",
  "private": true,
  "license": "UNLICENSED",
  "scripts": {
    "build": "nest build",
    "format": "prettier --ignore-unknown --write \"src/**/*.ts\" \"test/**/*.ts\"",
    "start": "nest start",
    "start:dev": "nest start --watch",
    "start:debug": "nest start --debug --watch",
    "start:prod": "node dist/main",
    "lint": "eslint \"{src,apps,libs,test}/**/*.ts\" --fix",
    "lint:quiet": "eslint \"{src,apps,libs,test}/**/*.ts\" --quiet",
    "test": "jest --passWithNoTests",
    "test:watch": "jest --watch",
    "test:cov": "jest --coverage",
    "test:debug": "node --inspect-brk -r tsconfig-paths/register -r ts-node/register node_modules/.bin/jest --runInBand",
    "test:e2e": "jest --config ./test/jest-e2e.json"
  },
  "dependencies": {
    "@hsoa/hsoa-library-commons": "workspace:*",
    "@hsoa/hsoa-library-config": "workspace:*",
    "@nestjs/common": "catalog:",
    "@nestjs/core": "catalog:",
    "@nestjs/platform-express": "catalog:",
    "@nestjs/axios": "catalog:api",
    "@nestjs/swagger": "catalog:api",
    "class-transformer": "catalog:",
    "class-validator": "catalog:",
    "express": "catalog:api",
    "reflect-metadata": "catalog:",
    "rxjs": "catalog:"
  },
  "devDependencies": {
    "@eslint/eslintrc": "catalog:dev",
    "@eslint/js": "catalog:dev",
    "@nestjs/cli": "catalog:dev",
    "@nestjs/schematics": "catalog:dev",
    "@nestjs/testing": "catalog:dev",
    "@types/express": "catalog:dev",
    "@types/jest": "catalog:dev",
    "@types/node": "catalog:dev",
    "@types/supertest": "catalog:dev",
    "eslint": "catalog:dev",
    "eslint-config-prettier": "catalog:dev",
    "eslint-plugin-prettier": "catalog:dev",
    "globals": "catalog:dev",
    "jest": "catalog:dev",
    "prettier": "catalog:dev",
    "source-map-support": "catalog:dev",
    "supertest": "catalog:dev",
    "ts-jest": "catalog:dev",
    "ts-loader": "catalog:dev",
    "ts-node": "catalog:dev",
    "tsconfig-paths": "catalog:dev",
    "typescript": "catalog:",
    "typescript-eslint": "catalog:dev"
  },
  "jest": {
    "moduleFileExtensions": ["js", "json", "ts"],
    "rootDir": "src",
    "testRegex": ".*\\.spec\\.ts$",
    "transform": {
      "^.+\\.(t|j)s$": "ts-jest"
    },
    "collectCoverageFrom": ["**/*.(t|j)s"],
    "coverageDirectory": "../coverage",
    "testEnvironment": "node"
  }
}
```

---

## API: tsconfig.json

```json
{
  "compilerOptions": {
    "module": "nodenext",
    "moduleResolution": "nodenext",
    "resolvePackageJsonExports": true,
    "esModuleInterop": true,
    "isolatedModules": true,
    "declaration": true,
    "removeComments": true,
    "emitDecoratorMetadata": true,
    "experimentalDecorators": true,
    "allowSyntheticDefaultImports": true,
    "target": "ES2023",
    "sourceMap": true,
    "outDir": "./dist",
    "paths": {
      "@hsoa/hsoa-library-commons": ["../hsoa-library-commons/dist"],
      "@hsoa/hsoa-library-config": ["../hsoa-library-config/dist"]
    },
    "baseUrl": "./",
    "incremental": true,
    "skipLibCheck": true,
    "strictNullChecks": true,
    "forceConsistentCasingInFileNames": true,
    "noImplicitAny": false,
    "strictBindCallApply": false,
    "noFallthroughCasesInSwitch": false
  }
}
```

---

## API: tsconfig.build.json

```json
{
  "extends": "./tsconfig.json",
  "exclude": ["node_modules", "test", "dist", "**/*spec.ts"]
}
```

---

## API: nest-cli.json

```json
{
  "$schema": "https://json.schemastore.org/nest-cli",
  "collection": "@nestjs/schematics",
  "sourceRoot": "src",
  "compilerOptions": {
    "deleteOutDir": true
  }
}
```

---

## API: eslint.config.mjs

```javascript
// @ts-check
import eslint from '@eslint/js';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import turboConfig from 'eslint-config-turbo/flat';

export default tseslint.config(
  {
    ignores: ['eslint.config.mjs'],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  eslintPluginPrettierRecommended,
  turboConfig,
  {
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.jest,
      },
      sourceType: 'commonjs',
      parserOptions: {
        sourceType: 'module',
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-floating-promises': 'warn',
      '@typescript-eslint/no-unsafe-argument': 'warn',
      '@typescript-eslint/no-unused-vars': 'error',
      "prettier/prettier": ["error", { endOfLine: "auto" }],
    },
  },
  {
    // Disable turbo env var check for test files
    files: ['**/*.spec.ts', '**/*.test.ts'],
    rules: {
      'turbo/no-undeclared-env-vars': 'off',
    },
  },
);
```

---

## API: .prettierrc

```json
{
  "singleQuote": true,
  "trailingComma": "all"
}
```

---

## API: .gitignore

```
# compiled output
/dist
/node_modules
/build

# Logs
logs
*.log
npm-debug.log*
pnpm-debug.log*
yarn-debug.log*
yarn-error.log*
lerna-debug.log*

# OS
.DS_Store

# Tests
/coverage
/.nyc_output

# IDEs and editors
/.idea
.project
.classpath
.c9/
*.launch
.settings/
*.sublime-workspace

# IDE - VSCode
.vscode/*
!.vscode/settings.json
!.vscode/tasks.json
!.vscode/launch.json
!.vscode/extensions.json

# dotenv environment variable files
.env
.env.development.local
.env.test.local
.env.production.local
.env.local

# temp directory
.temp
.tmp

# Runtime data
pids
*.pid
*.seed
*.pid.lock

# Diagnostic reports (https://nodejs.org/api/report.html)
report.[0-9]*.[0-9]*.[0-9]*.[0-9]*.json
```

---

## API: src/index.ts

```typescript
export * from './{name}-api.module';
```

---

## API: src/{name}-api.module.ts

```typescript
import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@hsoa/hsoa-library-config';

@Module({
  imports: [HttpModule, ConfigModule],
  controllers: [],
  providers: [],
  exports: [],
})
export class {PascalName}ApiModule {}
```

---

# Microservice Files

Directory structure:
```
hsoa-microservice-{name}/
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   ├── db/
│   │   ├── data-source.ts
│   │   └── migrations/
│   └── modules/
├── test/
│   └── jest-e2e.json
├── .env
├── .gitignore
├── .prettierrc
├── eslint.config.mjs
├── nest-cli.json
├── package.json
├── tsconfig.json
├── tsconfig.build.json
└── tsconfig.typeorm.json
```

---

## Microservice: package.json

If API package was created, include the `@hsoa/hsoa-api-{name}` dependency. Otherwise remove it.

```json
{
  "name": "hsoa-microservice-{name}",
  "version": "0.0.1",
  "description": "",
  "author": "",
  "private": true,
  "license": "UNLICENSED",
  "scripts": {
    "build": "nest build",
    "format": "prettier --write \"src/**/*.ts\" \"test/**/*.ts\"",
    "start": "nest start",
    "start:dev": "nest start --watch",
    "start:debug": "nest start --debug {debugPort} --watch",
    "start:prod": "node dist/main",
    "typeorm": "ts-node --project tsconfig.typeorm.json -r tsconfig-paths/register ./node_modules/typeorm/cli.js",
    "migration:run": "npm run typeorm -- migration:run -d ./src/db/data-source.ts",
    "migration:generate": "npm run typeorm -- migration:generate -d ./src/db/data-source.ts",
    "migration:revert": "npm run typeorm -- migration:revert -d ./src/db/data-source.ts",
    "lint": "eslint \"{src,apps,libs,test}/**/*.ts\" --fix",
    "lint:quiet": "eslint \"{src,apps,libs,test}/**/*.ts\" --quiet",
    "test": "jest --testPathIgnorePatterns=integration --passWithNoTests",
    "test:watch": "jest --watch",
    "test:cov": "jest --coverage",
    "test:debug": "node --inspect-brk -r tsconfig-paths/register -r ts-node/register node_modules/.bin/jest --runInBand",
    "test:e2e": "jest --config ./test/jest-e2e.json"
  },
  "dependencies": {
    "@hsoa/hsoa-api-{name}": "workspace:*",
    "@hsoa/hsoa-library-commons": "workspace:*",
    "@hsoa/hsoa-library-config": "workspace:*",
    "@hsoa/hsoa-library-health": "workspace:*",
    "@hsoa/hsoa-library-logging": "workspace:*",
    "@nestjs/common": "catalog:",
    "@nestjs/config": "catalog:appservice",
    "@nestjs/core": "catalog:",
    "@nestjs/mapped-types": "*",
    "@nestjs/platform-express": "catalog:",
    "@nestjs/swagger": "catalog:api",
    "@nestjs/typeorm": "catalog:microservice",
    "@nestjs/axios": "catalog:api",
    "class-transformer": "catalog:",
    "class-validator": "catalog:",
    "dotenv": "catalog:microservice",
    "pg": "catalog:microservice",
    "reflect-metadata": "catalog:",
    "rxjs": "catalog:",
    "typeorm": "catalog:microservice",
    "typeorm-naming-strategies": "catalog:microservice"
  },
  "devDependencies": {
    "@eslint/eslintrc": "catalog:dev",
    "@eslint/js": "catalog:dev",
    "@nestjs/cli": "catalog:dev",
    "@nestjs/schematics": "catalog:dev",
    "@nestjs/testing": "catalog:dev",
    "@testcontainers/postgresql": "catalog:dev",
    "@types/express": "catalog:dev",
    "@types/jest": "catalog:dev",
    "@types/node": "catalog:dev",
    "@types/supertest": "catalog:dev",
    "eslint": "catalog:dev",
    "eslint-config-prettier": "catalog:dev",
    "eslint-plugin-prettier": "catalog:dev",
    "globals": "catalog:dev",
    "jest": "catalog:dev",
    "prettier": "catalog:dev",
    "source-map-support": "catalog:dev",
    "supertest": "catalog:dev",
    "testcontainers": "catalog:dev",
    "ts-jest": "catalog:dev",
    "ts-loader": "catalog:dev",
    "ts-node": "catalog:dev",
    "tsconfig-paths": "catalog:dev",
    "typescript": "catalog:",
    "typescript-eslint": "catalog:dev"
  },
  "jest": {
    "moduleFileExtensions": ["js", "json", "ts"],
    "rootDir": "src",
    "testRegex": ".*\\.spec\\.ts$",
    "transform": {
      "^.+\\.(t|j)s$": "ts-jest"
    },
    "collectCoverageFrom": ["**/*.(t|j)s"],
    "coverageDirectory": "../coverage",
    "testEnvironment": "node"
  }
}
```

---

## Microservice: tsconfig.json

If API package was created, add `"@hsoa/hsoa-api-{name}": ["../hsoa-api-{name}/dist"]` to the `paths` object.

```json
{
  "compilerOptions": {
    "module": "nodenext",
    "moduleResolution": "nodenext",
    "resolvePackageJsonExports": true,
    "esModuleInterop": true,
    "isolatedModules": true,
    "declaration": true,
    "removeComments": true,
    "emitDecoratorMetadata": true,
    "experimentalDecorators": true,
    "allowSyntheticDefaultImports": true,
    "target": "ES2023",
    "sourceMap": true,
    "outDir": "./dist",
    "paths": {
      "@hsoa/hsoa-library-commons": ["../hsoa-library-commons/dist"],
      "@hsoa/hsoa-library-logging": ["../hsoa-library-logging/dist"]
    },
    "baseUrl": "./",
    "incremental": true,
    "skipLibCheck": true,
    "strictNullChecks": true,
    "forceConsistentCasingInFileNames": true,
    "noImplicitAny": false,
    "strictBindCallApply": false,
    "noFallthroughCasesInSwitch": false
  }
}
```

---

## Microservice: tsconfig.build.json

```json
{
  "extends": "./tsconfig.json",
  "exclude": ["node_modules", "test", "dist", "**/*spec.ts"]
}
```

---

## Microservice: tsconfig.typeorm.json

```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "module": "commonjs",
    "moduleResolution": "node"
  }
}
```

---

## Microservice: nest-cli.json

```json
{
  "$schema": "https://json.schemastore.org/nest-cli",
  "collection": "@nestjs/schematics",
  "sourceRoot": "src",
  "compilerOptions": {
    "deleteOutDir": true
  }
}
```

---

## Microservice: eslint.config.mjs

```javascript
// @ts-check
import eslint from '@eslint/js';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import turboConfig from 'eslint-config-turbo/flat';

export default tseslint.config(
  {
    ignores: ['eslint.config.mjs', 'src/db/migrations/**'],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  eslintPluginPrettierRecommended,
  turboConfig,
  {
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.jest,
      },
      sourceType: 'commonjs',
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-floating-promises': 'warn',
      '@typescript-eslint/no-unsafe-argument': 'warn',
      '@typescript-eslint/no-unsafe-return': 'warn',
      '@typescript-eslint/no-unsafe-assignment': 'warn',
      '@typescript-eslint/no-unsafe-member-access': 'warn',
      '@typescript-eslint/no-unsafe-call': 'warn',
      '@typescript-eslint/no-unused-vars': 'error',
      '@typescript-eslint/unbound-method': 'off',
      "prettier/prettier": ["error", { endOfLine: "auto" }],
    },
  },
  {
    // Disable turbo env var check for test files
    files: ['**/*.spec.ts', '**/*.test.ts'],
    rules: {
      'turbo/no-undeclared-env-vars': 'off',
    },
  },
);
```

---

## Microservice: .prettierrc

```json
{
  "singleQuote": true,
  "trailingComma": "all"
}
```

---

## Microservice: .gitignore

```
# compiled output
/dist
/node_modules
/build
/postgres-data

# Logs
logs
*.log
npm-debug.log*
pnpm-debug.log*
yarn-debug.log*
yarn-error.log*
lerna-debug.log*

# OS
.DS_Store

# Tests
/coverage
/.nyc_output

# IDEs and editors
/.idea
.project
.classpath
.c9/
*.launch
.settings/
*.sublime-workspace

# IDE - VSCode
.vscode/*
!.vscode/settings.json
!.vscode/tasks.json
!.vscode/launch.json
!.vscode/extensions.json

# dotenv environment variable files
.env
.env.development.local
.env.test.local
.env.production.local
.env.local

# temp directory
.temp
.tmp

# Runtime data
pids
*.pid
*.seed
*.pid.lock

# Diagnostic reports (https://nodejs.org/api/report.html)
report.[0-9]*.[0-9]*.[0-9]*.[0-9]*.json
```

---

## Microservice: .env

```env
# Port assignment for this microservice
# Microservices use ports in the 3100-3199 range
# Current assignments: brokerage=3100, consumer=3101, messaging=3102, documents=3103
PORT={port}

# Database Configuration
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=hsoa_db
DATABASE_SCHEMA={name}
DATABASE_USER=admin
DATABASE_PASSWORD=admin
DATABASE_SSL=false
DATABASE_SYNCHRONIZE=false
DATABASE_LOGGING=false

# Logging
LOG_LEVEL=info
APP_NAME=hsoa-microservice-{name}
```

---

## Microservice: src/main.ts

```typescript
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { GlobalExceptionFilter } from '@hsoa/hsoa-library-commons';
import { LoggerService } from '@hsoa/hsoa-library-logging';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  const logger = app.get(LoggerService);

  app.useGlobalFilters(
    new GlobalExceptionFilter({
      serviceName: 'hsoa-microservice-{name}',
      logger,
    }),
  );

  app.useGlobalPipes(new ValidationPipe());
  await app.listen(configService.getServicePort('{name}'));
}
void bootstrap();
```

---

## Microservice: src/app.module.ts

```typescript
import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@hsoa/hsoa-library-config';
import { HealthModule } from '@hsoa/hsoa-library-health';
import {
  LoggingModule,
  CorrelationIdMiddleware,
  HttpLoggingMiddleware,
} from '@hsoa/hsoa-library-logging';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';

@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const dbConfig = configService.getDatabaseConfig('{name}');
        return {
          type: 'postgres' as const,
          host: dbConfig.host,
          port: dbConfig.port,
          username: dbConfig.user,
          password: dbConfig.password,
          database: dbConfig.name,
          schema: dbConfig.schema,
          ssl: dbConfig.ssl ? { rejectUnauthorized: false } : false,
          synchronize: dbConfig.synchronize,
          logging: dbConfig.logging,
          entities: [__dirname + '/modules/**/*.entity.{ts,js}'],
          namingStrategy: new SnakeNamingStrategy(),
          migrations: [__dirname + '/db/migrations/*.{ts,js}'],
        };
      },
    }),
    HealthModule.forRootAsync({
      imports: [],
      inject: [],
      useFactory: () => ({
        database: { timeout: 5000 },
        memory: {
          heapUsedThreshold: 150 * 1024 * 1024,
          rssThreshold: 300 * 1024 * 1024,
        },
      }),
    }),
    LoggingModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(CorrelationIdMiddleware, HttpLoggingMiddleware)
      .forRoutes('*');
  }
}
```

---

## Microservice: src/db/data-source.ts

```typescript
import { DataSource } from 'typeorm';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';

const configService = new ConfigService();
const dbConfig = configService.getDatabaseConfig('{name}');

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: dbConfig.host,
  port: dbConfig.port,
  username: dbConfig.user,
  password: dbConfig.password,
  database: dbConfig.name,
  schema: dbConfig.schema,
  ssl: dbConfig.ssl ? { rejectUnauthorized: false } : false,
  synchronize: dbConfig.synchronize,
  logging: dbConfig.logging,
  entities: [`${__dirname}/../modules/**/*.entity.{ts,js}`],
  namingStrategy: new SnakeNamingStrategy(),
  migrations: [`${__dirname}/migrations/*.{ts,js}`],
});
```

---

## Microservice: test/jest-e2e.json

```json
{
  "moduleFileExtensions": ["js", "json", "ts"],
  "rootDir": ".",
  "testEnvironment": "node",
  "testRegex": ".e2e-spec.ts$",
  "transform": {
    "^.+\\.(t|j)s$": "ts-jest"
  }
}
```
