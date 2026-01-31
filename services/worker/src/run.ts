import {
  createDb,
  listQueuedExports,
  markRunning,
  markDone,
  markFailed,
  type DbClient,
} from "@slideforge/core";

import { generatePptxToFile } from "./pptx/generatePptxToFile.js";
import { env } from "./env.js";

async function claimNextQueuedExport(db: DbClient) {
  const [candidate] = await listQueuedExports(db, 1);
  if (!candidate) return null;

  // lock soft: on ne passe running QUE si encore queued (déjà implémenté côté core)
  const locked = await markRunning(db, candidate.id);
  return locked; // null si quelqu'un l'a pris entre temps
}

async function processOne(db: DbClient) {
  const job = await claimNextQueuedExport(db);
  if (!job) return;

  try {
    const outPath = await generatePptxToFile({
      exportId: job.id,
      presentationId: job.presentationId,
      exportsDir: env.EXPORTS_DIR,
    });

    const resultUrl = `file://${outPath}`;
    await markDone(db, job.id, resultUrl);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await markFailed(db, job.id, msg);
  }
}

export async function runForever() {
  const db = createDb(env.DATABASE_URL);

  // eslint-disable-next-line no-constant-condition
  while (true) {
    await processOne(db);
    await new Promise((r) => setTimeout(r, env.POLL_INTERVAL_MS));
  }
}

runForever().catch((e) => {
  // eslint-disable-next-line no-console
  console.error(e);
  process.exit(1);
});
