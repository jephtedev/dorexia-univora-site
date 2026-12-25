# UNIVORA BUSINESS — Database foundation

The initial PostgreSQL model is in schema.prisma.

## Local setup

1. Install the dependencies with npm install.
2. Copy .env.example to .env.local.
3. Set DATABASE_URL to a development PostgreSQL database you control.
4. Run npm run db:validate.
5. Run npm run db:generate.
6. When the schema has been reviewed and the development database is ready, create a migration with npm run db:migrate.

Do not point development commands at production. Do not commit .env.local or real credentials. Migrations must be reviewed before they are applied to any shared environment.

The schema is a starting model. It must pass Prisma validation and database integration tests before being treated as ready.
