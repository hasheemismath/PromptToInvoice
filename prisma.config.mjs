// Prisma CLI configuration (Prisma 7).
// Loads DATABASE_URL from .env.local / .env (Next.js convention) using Node's
// built-in env-file loader, so no extra dotenv dependency is needed.
import { defineConfig } from "prisma/config";

for (const file of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(file);
  } catch {
    // file is optional
  }
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env.DATABASE_URL,
  },
});
