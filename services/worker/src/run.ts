import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";

import { env } from "./env";
import { createDb } from "@slideforge/core/src/db/client";
import {
  listQueuedExports,
  markRunning,
  markDone,
  markFailed,
} from "@slideforge/core/src/repo/exports.repo";
import { getPresentation } from "@slideforge/core/src/repo/presentations.repo";

import PptxGenJS from "pptxgenjs";

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function ensureDir(dir: string) {
  await fs.mkdir(dir, { recursive: true });
}

async function generatePptx(params: { title: string; outPath: string }) {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";

  const slide = pptx.addSlide();
  slide.addText(params.title, { x: 1, y: 1, w: 11, h: 1 });

  await pptx.writeFile({ fileName: params.outPath });
}

async function processOne(db: ReturnType<typeof createDb>) {
  console.warn("[worker] polling exports…");

  const queued = await listQueuedExports(db, 1);
  const job = queued[0];

  if (!job) {
    console.warn("[worker] 0 export queued");
    return false;
  }

  console.warn(`[worker] found export → id=${job.id} presentationId=${job.presentationId}`);

  // lock: queued -> running
  console.warn(`[worker] trying lock → markRunning(${job.id})`);
  const locked = await markRunning(db, job.id);

  if (!locked) {
    console.warn(`[worker] lock refused (already running?) → id=${job.id}`);
    return true;
  }

  console.warn(`[worker] locked → id=${job.id} (status=running)`);

  try {
    const pres = await getPresentation(db, job.presentationId);
    if (!pres) {
      console.warn(`[worker] presentation not found → id=${job.presentationId}`);
      await markFailed(db, job.id, "Presentation not found");
      console.warn(`[worker] marked failed → id=${job.id}`);
      return true;
    }

    await ensureDir(env.EXPORTS_DIR);

    const filename = `export_${job.id}.pptx`;
    const outPath = path.join(env.EXPORTS_DIR, filename);

    console.warn(`[worker] generating pptx → ${outPath}`);
    await generatePptx({ title: pres.title, outPath });

    console.warn(`[worker] marking done → id=${job.id}`);
    await markDone(db, job.id, `file://${outPath}`);

    console.warn(`[worker] done ✅ → id=${job.id} url=file://${outPath}`);
    return true;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error(`[worker] failed ❌ → id=${job.id}`, err);
    await markFailed(db, job.id, message);
    console.warn(`[worker] marked failed → id=${job.id} reason=${message}`);
    return true;
  }
}

async function runWorker() {
  console.warn("[worker] booting…", new Date().toISOString());
  console.warn("[worker] env", {
    POLL_INTERVAL_MS: env.POLL_INTERVAL_MS,
    EXPORTS_DIR: env.EXPORTS_DIR,
    DATABASE_URL: env.DATABASE_URL ? "[set]" : "[missing]",
  });

  // Heartbeat = preuve de vie même si 0 job
  setInterval(() => {
    console.warn("[worker] alive", new Date().toISOString());
  }, 5000);

  const db = createDb(env.DATABASE_URL);

  for (;;) {
    const didWork = await processOne(db);
    if (!didWork) await sleep(env.POLL_INTERVAL_MS);
  }
}

runWorker().catch((e) => {
  console.error("[worker] fatal", e);
  process.exit(1);
});
