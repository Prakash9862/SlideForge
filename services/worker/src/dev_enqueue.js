// services/worker/src/dev_enqueue.ts
import { z } from "zod";
import { createDb, createPresentation, createExport } from "@slideforge/core";
const EnvSchema = z.object({
    DATABASE_URL: z.string().min(1),
    FORMAT: z.string().min(1).default("pptx"),
    TITLE: z.string().min(1).default("Hello"),
});
function out(line) {
    process.stdout.write(line + "\n");
}
function err(line) {
    process.stderr.write(line + "\n");
}
export async function main() {
    const parsed = EnvSchema.safeParse(process.env);
    if (!parsed.success) {
        err("❌ Missing/invalid env for dev_enqueue");
        err(JSON.stringify(parsed.error.flatten(), null, 2));
        process.exitCode = 1;
        return;
    }
    const { DATABASE_URL, FORMAT, TITLE } = parsed.data;
    const db = createDb(DATABASE_URL);
    const pres = await createPresentation(db, { title: TITLE, slides: [] });
    const exp = await createExport(db, { presentationId: pres.id, format: FORMAT });
    out("✅ Enqueued export job");
    out(`presentationId=${pres.id}`);
    out(`exportId=${exp.id}`);
    out(`status=${String(exp.status)}`);
}
main().catch((e) => {
    process.stderr.write(`❌ dev_enqueue failed: ${e instanceof Error ? e.stack ?? e.message : String(e)}\n`);
    process.exitCode = 1;
});
