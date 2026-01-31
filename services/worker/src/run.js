// services/worker/src/run.ts
import fs from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { createDb, claimNextQueuedExport, // doit exister côté core (ou équivalent) — cf remarque plus bas
markExportRunning, markExportDone, markExportFailed, generatePptxToFile, // worker: génère un pptx réel
 } from "@slideforge/core";
const EnvSchema = z.object({
    DATABASE_URL: z.string().min(1),
    EXPORTS_DIR: z.string().min(1).default("/tmp/slideforge-exports"),
    POLL_INTERVAL_MS: z.coerce.number().int().positive().default(1500),
});
function log(line) {
    process.stdout.write(line + "\n");
}
function logErr(line) {
    process.stderr.write(line + "\n");
}
async function ensureDir(dir) {
    await fs.mkdir(dir, { recursive: true });
}
export async function runOnce() {
    const parsed = EnvSchema.safeParse(process.env);
    if (!parsed.success) {
        logErr("❌ Worker env invalid");
        logErr(JSON.stringify(parsed.error.flatten(), null, 2));
        process.exitCode = 1;
        return;
    }
    const { DATABASE_URL, EXPORTS_DIR } = parsed.data;
    const db = createDb(DATABASE_URL);
    // 1) Claim un job queued (lock transactionnel)
    const job = await claimNextQueuedExport(db);
    if (!job)
        return;
    // 2) Passe running
    await markExportRunning(db, job.id);
    const outFile = path.join(EXPORTS_DIR, `${job.id}.pptx`);
    try {
        await ensureDir(EXPORTS_DIR);
        // 3) Génère un pptx réel sur disque
        await generatePptxToFile(db, {
            exportId: job.id,
            presentationId: job.presentationId,
            format: job.format,
            outputPath: outFile,
        });
        // 4) Done + resultUrl
        // resultUrl: dans ta version actuelle tu sembles stocker un lien (file:// ou http)
        // Ici on met un file:// local, c’est le minimum “réel” et stable.
        const resultUrl = `file://${outFile}`;
        await markExportDone(db, job.id, { resultUrl });
        log(`[worker] done export=${job.id} -> ${resultUrl}`);
    }
    catch (e) {
        const message = e instanceof Error ? e.message : String(e);
        await markExportFailed(db, job.id, { error: message });
        logErr(`[worker] failed export=${job.id} error=${message}`);
    }
}
export async function loop() {
    const parsed = EnvSchema.safeParse(process.env);
    if (!parsed.success) {
        logErr("❌ Worker env invalid");
        logErr(JSON.stringify(parsed.error.flatten(), null, 2));
        process.exitCode = 1;
        return;
    }
    const { POLL_INTERVAL_MS } = parsed.data;
    log(`[worker] booting… poll=${POLL_INTERVAL_MS}ms`);
    for (;;) {
        await runOnce();
        await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
    }
}
loop().catch((e) => {
    logErr(`❌ worker loop crashed: ${e instanceof Error ? e.stack ?? e.message : String(e)}`);
    process.exitCode = 1;
});
