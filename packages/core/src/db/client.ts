import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";

import * as schema from "./schema";

// Pool PostgreSQL (Node.js)
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Instance Drizzle canonique
export const db = drizzle(pool, {
  schema,
  logger: false,
});

// Optionnel : export du pool si un jour tu en as besoin ailleurs
export { pool };
