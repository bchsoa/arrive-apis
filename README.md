# Backend services for [Arrive](https://hsoa.atlassian.net/wiki/spaces/IVE/pages/2523138/Welcome+to+HSOA+Product+Engineering)

The backend services consist of a combination of Microservices, Libraries, and APIs

### Microservices
Microservices are divided up into two categories:
- Appservices - These are traditional NestJS applications where each one is associated with a client app directly. 
For example, `hsoa-appservice-arrive`. Appservices are exposed via an accessible domain / IP for clients to interact with.
- Microservices - These are traditional NestJS applications in a traditional microservice architecture in that each one is a 
thin slice of the business that is able to scale independently of other services.

### APIs
API projects are directly related to their specific service and provide the following:
- Interfaces - used to provide contracts and abstraction for the related services objects
- Models/DTO's - used to transform entity data into consumable and deliverable data objects. This allows us to control
what data is exposed from the database (or external service) and protect sensitive data as well as control the flow of data.
- HTTP Clients - Each API will provide an HTTP Client that can be consumed by any other service to interact with any othe service.
This prevents the need to create custom HTTP clients throughout all the services. For example, if the `consumer` service needed to
talk to the `brokerage` service, the `consumer` service would use the `hsoa-api-brokerage` module to access the HTTP Client.

### Libraries
Library projects are common and/or utility projects that contain shared application code with any/all services.

### Naming Conventions
- Appservices - `hsoa-appservice-<name>`
- Microservices - `hsoa-microservice-<name>`
- APIs - `hsao-api-<name>` - `<name>` should match the Service it is associated to.
- Libraries - `hsoa-library-name`

Once the NestJS CLI is installed, run `nest new <project-name>` to generate a new project. 

> [!! IMPORTANT !!] - Remove the `.git` folder from the newly created project 

_We need to spend some time deciding if this is necessary for Library projects or if they just need to be Node projects_

#### Common Packages
For the services, these are packages that will be necessary in addition to what NestJS pre-installs
- `class-validator`
- `class-transformer`
- `@nestjs/typeorm`
- `typeorm`
- `pg`

For the APIs, these are the packages that will be necessary in addition to what NestJS pre-installs
- `class-validator`
- `class-transformer`
- `@nestjs/axios`
- `@nestjs/swagger`

### Database Migration Strategy
We are using [TypeORM](https://typeorm.io/docs). It comes with a cli migration tool. Each service (microservice/appservice)
will need to provide its own migration path as each service has its own database.

- Migration files for every project should be located in `/src/db/migrations`
- The data source definition should be located in `/src/db` and should be named `data-source-ts`
- You'll need to add the following script to the `package.json`
    - `"typeorm": "ts-node -r tsconfig-paths/register ./node_modules/typeorm/cli.js"`

#### Generating a migration file
Once you've defined entities you'll need to generate a migration file that can later be executed to create the database structure in the database.

To generate a migration script, execute the following:
`npm run typeorm -- migration:generate ./src/db/migrations/<name> -d ./src/db/data-source.ts`

The `<name>` of the script should follow these rules:
- If the service has not been promoted to production yet, always have one migration file called `db-init`.
- After the first promotion of a service to production it will be necessary to generate migration files 
for any features being worked on. The names should follow this pattern:
  - `<JIRA-##>-<short-desc>` - example: `BLD-345-company-columns`

#### Running a migration
Once you're ready to test your migrations in the database, you'll need to execute the migrations.

` npm run typeorm -- migration:run -d ./src/db/data-source.ts`

_Note: running migrations will create a `migrations` table in the database to track which have ran. If you need to run 
a migration again, you will need to either drop the `migrations` table all together or simply delete rows related to the migrations
you need to run again._

#### Notes
- If Grafana is running on the machine, npm run commands must specify PORT=3001
` PORT=3001 npm run start:dev `

### Unit Test Setup
- in the eslint.config.mjs file, add these rules:
  'no-unused-vars': 'warn',
  'no-undef': 'warn',
- "tsconfig-paths-jest" needs to be added to the package.json dependencies
- package.json needs to have this added to the jest section to handle @ghsoa path aliases to local src files and imports statements in modules

`
    "transform": {
      "^.+\\.(t|j)s$": ["ts-jest", {
        "useESM": true,
        "tsconfig": "tsconfig.json"
      }]
    },
    "extensionsToTreatAsEsm": [".ts"],
    "moduleNameMapper": {
      "^@hsoa/(.*)$": "<rootDir>/../$1/src" //(may not work - hardwiring worked: "@hsoa/hsoa-api-consumer": "../hsoa-api-consumer/src")
    },
`