import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { db } from "@/server/db";
import { listExportsByPresentationId } from "@slideforge/core";

const QuerySchema = z.object({
  presentationId: z.string().uuid(),
});

export async function GET(req: NextRequest) {
  if (!db) {
    return NextResponse.json(
      { error: "Server misconfigured: DATABASE_URL missing" },
      { status: 500 },
    );
  }

  const url = new URL(req.url);
  const raw = { presentationId: url.searchParams.get("presentationId") };

  const parsed = QuerySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const items = await listExportsByPresentationId(db, parsed.data.presentationId);

  return NextResponse.json({ items }, { status: 200 });
}
