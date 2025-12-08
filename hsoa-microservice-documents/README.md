# Document Microservice

This is a NestJS microservice for managing and storing documents in the HSOA backend architecture.

## Getting Started

### Prerequisites

- Node.js (v18+)
- pnpm
- PostgreSQL

### Installation

From the root of the monorepo:

```bash
pnpm install
```

From within this service directory:

```bash
pnpm install
```

### Configuration

Copy `.env.tpl` to `.env` and update the environment variables as needed:

```bash
cp .env.tpl .env
```

### Development

Start the service in watch mode:

```bash
pnpm run start:dev
```

### Building

```bash
pnpm run build
```

### Production

```bash
pnpm run start:prod
```

## Database

### Running Migrations

```bash
pnpm run migration:run
```

### Generating Migrations

```bash
pnpm run migration:generate ./src/db/migrations/MigrationName
```

### Reverting Migrations

```bash
pnpm run migration:revert
```

## Testing

Run unit tests:

```bash
pnpm test
```

Run e2e tests:

```bash
pnpm run test:e2e
```

## Linting and Formatting

Lint the code:

```bash
pnpm lint
```

Format the code:

```bash
pnpm format
```

## API Documentation

Once the service is running, view the API documentation at:

```
http://localhost:3103/api/docs
```

## Architecture

This service follows the HSOA microservice architecture patterns:

- **Controllers**: Handle HTTP requests and responses
- **Services**: Contain business logic
- **Entities**: TypeORM database entities
- **Modules**: Feature modules that organize related components
- **Config**: Configuration management

## Dependencies

Key dependencies:

- `@nestjs/common` - Core NestJS
- `@nestjs/typeorm` - ORM integration
- `@nestjs/config` - Configuration management
- `@nestjs/swagger` - API documentation
- `typeorm` - ORM
- `pg` - PostgreSQL driver

## Related Packages

- `@hsoa/hsoa-api-document` - API DTOs and HTTP clients (when created)
- `@hsoa/hsoa-library-commons` - Shared utilities and helpers

## License

UNLICENSED

