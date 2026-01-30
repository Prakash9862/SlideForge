import { NextResponse } from "next/server";

import { ExportCreateRequest, ExportCreateResponse } from "@slideforge/contracts";
import { db } from "@/server/db";

// ⛔️ Pas de deep-import depuis @slideforge/core/src/...
// ✅ On réutilise les helpers “repo” du core (injection conn)
import { getPresentation } from "@slideforge/core/src/repo/presentations.repo";
import { createExport } from "@slideforge/core/src/repo/exports.repo";

export async function POST(req: Request) {
  if (!db) {
    return NextResponse.json(
      { error: "Server misconfigured: DATABASE_URL missing" },
      { status: 500 },
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = ExportCreateRequest.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { presentationId, format } = parsed.data;

  const pres = await getPresentation(db, presentationId);
  if (!pres) {
    return NextResponse.json({ error: "Presentation not found" }, { status: 404 });
  }

  const created = await createExport(db, { presentationId, format });

  const res = ExportCreateResponse.parse({
    exportId: created.id,
    status: created.status,
  });

  return NextResponse.json(res);
}
