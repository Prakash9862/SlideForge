// services/worker/src/env.ts
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

/**
 * On charge les .env de façon déterministe (sans magie Next),
 * parce que le worker n'est PAS Next.
 *
 * Priorité (du plus local au plus global) :
 *  - services/worker/.env.local
 *  - services/worker/.env
 *  - (repo root)/.env.local
 *  - (repo root)/.env
 */
function loadDotenv() {
  const cwd = process.cwd();

  // repo root probable : .../SlideForge/services/worker -> remonte de 2
  const repoRootGuess = path.resolve(cwd, "..", "..");

  const candidates = [
    path.resolve(cwd, ".env.local"),
    path.resolve(cwd, ".env"),
    path.resolve(repoRootGuess, ".env.local"),
    path.resolve(repoRootGuess, ".env"),
  ];

  for (const p of candidates) {
    if (fs.existsSync(p)) {
      dotenv.config({ path: p });
    }
  }
}

loadDotenv();

const EnvSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  EXPORTS_DIR: z.string().min(1).default("/tmp/slideforge-exports"),
  POLL_INTERVAL_MS: z.coerce.number().int().positive().default(1500),
});

const parsed = EnvSchema.safeParse(process.env);

if (!parsed.success) {
  // message lisible (pas juste une stack Zod brutale)
  // eslint-disable-next-line no-console
  console.error("❌ Worker env invalid");
  // eslint-disable-next-line no-console
  console.error(JSON.stringify(parsed.error.flatten(), null, 2));
  process.exit(1);
}

export const env = parsed.data;
