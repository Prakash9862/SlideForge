import { defineConfig } from "drizzle-kit";

export default defineConfig({
  // chemins RELATIFS à packages/core (important en monorepo)
  schema: "./src/db/schema.ts",
  out: "./drizzle",

  dialect: "postgresql",

  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
