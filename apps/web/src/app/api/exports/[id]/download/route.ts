import { NextRequest, NextResponse } from "next/server";
import path from "node:path";
import fs from "node:fs/promises";
import { z } from "zod";

import { db } from "@/server/db";
import { getExport } from "@slideforge/core";

const ParamsSchema = z.object({ id: z.string().uuid() });

function exportsDir(): string {
  // mets ça dans apps/web/.env.local
  // EXPORTS_DIR=/home/vince/Prakash/projets/SlideForge/services/worker/.exports
  return path.resolve(
    process.env.EXPORTS_DIR ?? path.resolve(process.cwd(), "../services/worker/.exports"),
  );
}

function normalizeResultUrl(resultUrl: string): string {
  if (resultUrl.startsWith("file://")) return resultUrl.replace(/^file:\/\//, "");
  return resultUrl;
}

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!db) {
    return NextResponse.json(
      { error: "Server misconfigured: DATABASE_URL missing" },
      { status: 500 },
    );
  }

  const raw = await ctx.params;
  const parsed = ParamsSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  const job = await getExport(db, parsed.data.id);
  if (!job) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (job.status !== "done" || !job.resultUrl) {
    return NextResponse.json({ error: "Export not ready", status: job.status }, { status: 409 });
  }

  const base = exportsDir();
  const filePath = path.resolve(normalizeResultUrl(job.resultUrl));

  // garde-fou anti path traversal
  if (!filePath.startsWith(base + path.sep)) {
    return NextResponse.json({ error: "Forbidden path" }, { status: 403 });
  }

  const buf = await fs.readFile(filePath);
  const filename = path.basename(filePath);

  return new NextResponse(buf, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
