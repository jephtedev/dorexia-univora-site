# UNIVORA BUSINESS — Database foundation

The PostgreSQL model is defined in `schema.prisma`. The project uses Prisma ORM 7 with the PostgreSQL driver adapter.

## Local setup

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local`.
3. Set `DATABASE_URL` to a PostgreSQL development database you control.
4. Run `npm run db:validate`.
5. Run `npm run db:generate`.
6. Run the unit tests with `npm test`.
7. Review the committed SQL migrations under `prisma/migrations/`.
8. Only against a disposable or explicitly approved development database, apply committed migrations with `npx prisma migrate deploy`.

Prisma CLI reads the datasource URL from the root `prisma.config.ts`. The generated client is written to `generated/prisma`; application code imports it from that directory. The runtime PostgreSQL connection uses `@prisma/adapter-pg`.

Do not point development commands at production. Do not commit `.env.local` or real credentials. Migrations must be reviewed before they are applied to any shared environment.

The initial PostgreSQL schema is recorded in `prisma/migrations/20261225183000_init/`. The migration is versioned but has not been applied to a real database. Treat all migrations as reviewed source code; never point local development commands at production.
