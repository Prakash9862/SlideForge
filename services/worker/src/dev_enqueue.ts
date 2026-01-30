import "dotenv/config";
import { createDb } from "@slideforge/core/src/db/client";
import { createPresentation } from "@slideforge/core/src/repo/presentations.repo";
import { createExport } from "@slideforge/core/src/repo/exports.repo";

async function main() {
  const db = createDb(process.env.DATABASE_URL!);

  const pres = await createPresentation(db, {
    title: "Premier PPTX SlideForge",
    slides: [{ id: "s1", type: "title", title: "SlideForge", subtitle: "First export" }],
  });

  console.warn("presentation created:", pres.id);

  const exp = await createExport(db, {
    presentationId: pres.id,
    format: "pptx",
  });

  console.warn("export queued:", exp.id);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
