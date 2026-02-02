// services/worker/src/dev_enqueue.ts
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import { z } from "zod";
import { createDb, createExport, createPresentation } from "@slideforge/core";

/**
 * Même logique que env.ts : ce script est node/tsx, pas Next.
 */
function loadDotenv() {
  const cwd = process.cwd();
  const repoRootGuess = path.resolve(cwd, "..", "..");

  const candidates = [
    path.resolve(cwd, ".env.local"),
    path.resolve(cwd, ".env"),
    path.resolve(repoRootGuess, ".env.local"),
    path.resolve(repoRootGuess, ".env"),
  ];

  for (const p of candidates) {
    if (fs.existsSync(p)) dotenv.config({ path: p });
  }
}

loadDotenv();

const EnvSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  FORMAT: z.literal("pptx").default("pptx"),
  TITLE: z.string().min(1).default("Hello"),
});

function out(line: string) {
  process.stdout.write(line + "\n");
}

function die(msg: string, details?: unknown): never {
  process.stderr.write(`❌ ${msg}\n`);
  if (details) process.stderr.write(`${JSON.stringify(details, null, 2)}\n`);
  process.exit(1);
}

async function main() {
  const parsed = EnvSchema.safeParse(process.env);
  if (!parsed.success) {
    die("Missing/invalid env for dev_enqueue", parsed.error.flatten());
  }

  const { DATABASE_URL, FORMAT, TITLE } = parsed.data;

  const db = createDb(DATABASE_URL);

  const pres = await createPresentation(db, { title: TITLE, slides: [] });
  if (!pres) die("createPresentation returned null");

  const exp = await createExport(db, { presentationId: pres.id, format: FORMAT });
  if (!exp) die("createExport returned null");

  out("✅ Enqueued export job");
  out(`presentationId=${pres.id}`);
  out(`exportId=${exp.id}`);
  out(`status=${String(exp.status)}`);
}

main().catch((e) => {
  const msg = e instanceof Error ? (e.stack ?? e.message) : String(e);
  die("dev_enqueue failed", msg);
});
