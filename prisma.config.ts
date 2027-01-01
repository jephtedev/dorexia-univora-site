import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Prisma Client generation does not require a live database. Keep a local-only
    // placeholder for build-time commands; runtime and migration commands still
    // require a real DATABASE_URL from the server environment.
    url: process.env.DATABASE_URL ?? "postgresql://build:build@127.0.0.1:5432/dorexia_build",
  },
});
