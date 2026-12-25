import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  // La valeur de repli permet `prisma generate` sans base (build Docker).
  datasource: { url: process.env.DATABASE_URL ?? "postgresql://localhost:5432/cultura" },
});
