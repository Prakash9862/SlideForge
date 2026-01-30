import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "./schema";

export function createDb(databaseUrl: string) {
  const pool = new Pool({ connectionString: databaseUrl });

  // logger:false pour éviter le bruit (on pourra le rendre paramétrable plus tard)
  return drizzle(pool, { schema, logger: false });
}

export type DbClient = ReturnType<typeof createDb>;
