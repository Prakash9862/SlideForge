import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema.js";

export type DbClient = ReturnType<typeof createDb>;

export function createDb(databaseUrl: string = process.env.DATABASE_URL ?? "") {
  if (!databaseUrl) {
    throw new Error("DATABASE_URL missing");
  }

  const pool = new Pool({ connectionString: databaseUrl });

  // drizzle() renvoie un client avec .select/.insert/.update + transaction()
  return drizzle(pool, { schema });
}
