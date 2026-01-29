# Copilot / AI assistant instructions for Arrive backend repo

Be concise. Make changes that follow existing conventions and prefer minimal, well-scoped edits. Below are the key points an AI coding agent needs to be immediately productive with this monorepo.

1. Big picture architecture
- Monorepo of NestJS applications: microservices (`hsoa-microservice-*`), appservices (`hsoa-appservice-*`), and API packages (`hsoa-api-*`). See the root `README.md` for naming guidance.
- Each service is a full NestJS project (its own `package.json`, `src/`, `test/`). Services are independent and communicate via HTTP clients provided by API packages.
- API packages expose DTOs, interfaces, and HTTP clients used by other services (example: `hsoa-api-brokerage/src/http/company.client.ts`). Services import DTOs from API packages (e.g. `@hsoa/hsoa-api-brokerage`).

2. Where to look for common patterns/examples
- HTTP client pattern: `hsoa-api-brokerage/src/http/company.client.ts` — uses `@nestjs/axios` + `firstValueFrom(this.http.get<T>(...))` and returns typed DTOs.
- Service → entity → DTO mapping: `hsoa-microservice-brokerage/src/brokerage/services/company.service.ts` maps TypeORM entities to API DTOs (construct DTOs manually and assign fields).
- TypeORM pattern: entities under `src/**/entities`, data-source + migrations under `src/db/` and migration files in `src/db/migrations`.
 - Operations interface contracts: define shared method signatures in API packages and have both clients and services implement them. Example: `hsoa-api-auth/src/api/communication-consents/communication-consents.operations.ts`, implemented by `hsoa-api-auth/src/http/communication-consent.client.ts` and `hsoa-appservice-auth/src/modules/communication-consents/communication-consents.service.ts`.

3. Developer workflows (commands and where to run them)
- Install & run a service locally: cd into the service folder (for example `hsoa-microservice-consumer`) and run `npm install` then:
  - Dev: `npm run start:dev` (uses `nest start --watch`)
  - Prod build: `npm run build` then `npm run start:prod` (runs `node dist/main`)
- Tests:
  - Unit: `npm test`
  - E2E (per service): `npm run test:e2e` (uses `test/jest-e2e.json`)
- Lint/format: `npm run lint` / `npm run format`
- TypeORM migrations (per-service): packages include a `typeorm` script using ts-node. Migration generation and run are executed from the service folder. See the root README migration examples:
  - Generate: `npm run typeorm -- migration:generate ./src/db/migrations/<name> -d ./src/db/data-source.t`
  - Run: `npm run typeorm -- migration:run -d ./src/db/data-source.t`
  Note: confirm the exact data-source filename in the service (look under `src/db`).

4. Conventions and patterns to preserve
- Naming: `hsoa-microservice-<name>`, `hsoa-appservice-<name>`, `hsoa-api-<name>`.
- DTOs and API contracts live in `hsoa-api-*` packages and are imported by services (do not duplicate DTOs across services).
- Database migrations: one `db-init` migration for services not yet in production; after production use JIRA-prefixed names like `BLD-345-short-desc`.
- Use explicit mapping between entities and DTOs (avoid returning entities directly from controllers).
- Injection pattern: TypeORM repositories are injected with `@InjectRepository(Entity)` in services.
- **Type safety**: Avoid using `:any` type annotations. Use proper types, interfaces, or `unknown` with type guards when the type is truly dynamic.
 - **Operations interfaces**: Place operation contracts in `hsoa-api-*` and implement them in **both HTTP clients and controllers** to prevent drift between API contract and implementation. Services do NOT implement the operations interface since they are not part of the API contract.
 - **UUID generation in application layer**: Do NOT use database defaults like `gen_random_uuid()` for ID columns. IDs are generated in the application via `BaseEntity`'s `@BeforeInsert()` hook using `uuidv7()`. Migration ID columns should be `uuid NOT NULL` with `isPrimary: true` but no `default` property.
 - **Create endpoints return IDs**: POST/create responses should return the created resource ID (not the full entity/DTO) and apply `LocationHeaderInterceptor` to populate the `Location` header.
 - **Swagger decorations**: Add `@ApiProperty` decorations to DTOs in API packages to keep documentation consistent.
 - **REST routes use plurals**: Prefer plural resource names in routes (e.g., `/users/:userId` rather than `/user/:userId`).
 - **Non-nullable required fields**: Keep required attributes non-nullable across entities and DTOs (e.g., `userId`, `phone`). Use optional fields in PATCH requests only for partial updates.
 - **Object-literal converters**: Prefer object literals when mapping entities to DTOs in converter functions (avoid `new/assign` patterns).

5. Integration and cross-component communication
- Inter-service communication primarily uses HTTP clients provided by `hsoa-api-*` packages; these clients wrap `@nestjs/axios` and return typed DTOs.
- Exports: API packages provide typed request and response objects under `src/api/input` and `src/api/output`.

6. Files to check when changing behavior
- Module wiring: `src/config.module.ts` or feature module files (e.g., `brokerage.module.ts`) — add providers/controllers here.
- Controllers: `src/**/controller.ts` - follow existing route prefixes and DTO usage.
- Services: `src/**/services/*.ts` - repository injection & DTO mapping.
- API client code: `hsoa-api-*/src/http/*.ts` — maintain pattern of returning typed DTOs and handling headers/status.
- DB config/migration: `src/db/data-source.*` and `src/db/migrations`.

7. Examples to copy/paste (follow these patterns)
- HTTP GET with typed response (from `company.client.ts`):
  - `const response = await firstValueFrom(this.http.get<T>(url)); return response.data;`
- Repository injection and DTO mapping (from `company.service.ts`):
  - `@InjectRepository(CompanyEntity) private companyRepository: Repository<CompanyEntity>`
  - Map entity fields into DTO instances (construct DTO and assign properties explicitly).
 - Operations interface (API package):
   ```ts
   // hsoa-api-*/src/api/<feature>/<feature>.operations.ts
   export interface FeatureOperations {
     create(request: CreateFeatureRequest): Promise<CreateFeatureResponse>;
     findById(id: string): Promise<GetFeatureResponse>;
     update(id: string, request: UpdateFeatureRequest): Promise<void>;
     upsertByKey(key: string, request: UpdateFeatureRequest): Promise<CreateFeatureResponse>;
   }
   ```
 - Client implements operations:
   ```ts
   @Injectable()
   export class FeatureClient implements FeatureOperations {
     async create(req: CreateFeatureRequest): Promise<CreateFeatureResponse> {
       const { data } = await firstValueFrom(this.http.post<CreateFeatureResponse>(`${base}/features`, req));
       return data;
     }
     // ... other methods
   }
   ```
 - Service does NOT implement operations (not part of API contract), but returns ID on create:
   ```ts
   @Injectable()
   export class FeaturesService {
     async create(req: CreateFeatureRequest): Promise<CreateFeatureResponse> {
       const saved = await this.repo.save({ /* map from req */ });
       return { id: saved.id };
     }
   }
   ```
 - Controller implements operations (delegates to service):
   ```ts
   @Controller('/api/v1/features')
   export class FeaturesController implements FeatureOperations {
     constructor(private readonly service: FeaturesService) {}
     
     @Post()
     @HttpCode(201)
     @UseInterceptors(new LocationHeaderInterceptor('/api/v1/features'))
     async create(@Body() req: CreateFeatureRequest): Promise<CreateFeatureResponse> {
       return this.service.create(req);
     }
     // ... other methods matching the interface
   }
   ```
 - Location header on POST:
   ```ts
   @Post()
   @HttpCode(201)
   @UseInterceptors(new LocationHeaderInterceptor('/api/v1/features'))
   async create(@Body() req: CreateFeatureRequest): Promise<CreateFeatureResponse> {
     return this.service.create(req);
   }
   ```
 - Object-literal converter:
   ```ts
   export function toFeatureDTO(entity: FeatureEntity): FeatureModel {
     return {
       id: entity.id,
       name: entity.name,
       createdAt: entity.createdAt,
       updatedAt: entity.updatedAt,
     };
   }
   ```

8. Guardrails for code changes
- Keep API contracts stable: if changing DTO shapes, update all consumers and bump versions of API packages.
- Avoid changing global project conventions (naming, migration locations) without an explicit repo-wide decision recorded in root README.
- When adding migrations, follow the existing migration naming conventions and place files under `src/db/migrations`.

9. Quick checklist for PRs an agent should produce
- Update only the minimal files needed.
- Ensure imported DTOs come from `hsoa-api-*` when applicable.
- Add/update migrations under `src/db/migrations` if DB changes are required.
- **ALWAYS run `npm run lint` in ALL affected packages upon feature completion** — fix any lint errors before considering the task done.
- Run `npm test` in the affected package locally; include test changes if logic changed.
- Update service `package.json` scripts only when necessary and explain why in PR description.
 - Define/update the operations interface in `hsoa-api-*` and ensure both HTTP client and controller implement it.
 - **CRITICAL**: Only controllers and HTTP clients implement the operations interface (not services). Services are not part of the API contract.
 - Confirm create endpoints return only IDs and apply `LocationHeaderInterceptor` on POST routes.
 - Add/verify Swagger `@ApiProperty` decorations on DTOs.
 - Use plural resource names in routes (e.g., `/users/:userId`).
 - Keep required fields non-nullable across DTOs and entities; use optional fields only for PATCH semantics.

10. Conventional Comments for PR Reviews
When reviewing PRs or providing feedback, use Conventional Comments to communicate intention clearly:

**Format**: `<label> [decorations]: <subject>`

**Common Labels**:
- `praise:` - Highlight something positive (encourages good practices)
- `nitpick:` - Minor, preference-based suggestion (non-blocking)
- `suggestion:` - Propose an improvement with clear reasoning
- `issue:` - Point out a specific problem that needs resolution
- `todo:` - Small, necessary change required before merge
- `question:` - Request clarification or raise a potential concern
- `thought:` - Share an idea that emerged during review (non-blocking)
- `note:` - Highlight important information to consider

**Decorations**:
- `(non-blocking)` - Comment doesn't prevent PR acceptance
- `(blocking)` - Must be resolved before merge
- `(if-minor)` - Author decides if change is trivial enough to address

**Examples**:
```
praise: Excellent use of TypeORM converters here! This pattern keeps our DTOs clean.

suggestion (non-blocking): Consider extracting this HTTP client logic into a reusable method in the API package.

issue (blocking): This migration is missing the down() method, which is required for all production migrations.

nitpick: The variable name `data` could be more descriptive, like `companyData`.

question: Should this endpoint validate that the user has permission to access this brokerage?

todo: Add unit tests for the error handling path in this service method.
```

For more details: https://conventionalcomments.org/

If any section above is unclear or you want more examples (e.g., controller wiring, data-source file layout, or migration examples from a specific service), tell me which service or file to use and I will expand or adjust this file.
