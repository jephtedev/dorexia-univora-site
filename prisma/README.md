# UNIVORA BUSINESS — Database foundation

The PostgreSQL model is defined in `schema.prisma`. The project uses Prisma ORM 7 with the PostgreSQL driver adapter.

## Local setup

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local`.
3. Set `DATABASE_URL` to a PostgreSQL development database you control.
4. Run `npm run db:validate`.
5. Run `npm run db:generate`.
6. Run the unit tests with `npm test`.
7. Only after reviewing the schema and confirming the development database is ready, create a migration with `npm run db:migrate`.

Prisma CLI reads the datasource URL from the root `prisma.config.ts`. The generated client is written to `generated/prisma`; application code imports it from that directory. The runtime PostgreSQL connection uses `@prisma/adapter-pg`.

Do not point development commands at production. Do not commit `.env.local` or real credentials. Migrations must be reviewed before they are applied to any shared environment.

The schema is a starting model. It must pass Prisma validation, unit tests, and database integration tests before being treated as ready. No migration has been applied to a real database.
